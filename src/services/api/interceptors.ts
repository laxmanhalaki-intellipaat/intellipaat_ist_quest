import type { ApisauceInstance } from 'apisauce';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { secureStorage } from '@services/storage/secureStorage';
import { logger } from '@utils/logger';
import { ApiError } from './errors';
import { isSessionOver } from './refreshSession';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

type AuthHandlers = {
  /** Calls the refresh endpoint, stores new tokens, returns the new access token. */
  refresh: () => Promise<string>;
  /** Called when the server refuses the refresh token, e.g. dispatch(logout()). */
  onAuthFailure: () => void;
};

let authHandlers: AuthHandlers | null = null;

/** Wired from the app layer so services never import features. */
export function configureAuthHandlers(handlers: AuthHandlers | null) {
  authHandlers = handlers;
}

let refreshPromise: Promise<string> | null = null;

/** Ensures only one refresh request runs; concurrent 401s wait for it. */
function refreshOnce(): Promise<string> {
  if (!authHandlers)
    return Promise.reject(new Error('Auth handlers not configured'));
  if (!refreshPromise) {
    refreshPromise = authHandlers.refresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/**
 * The error a call fails with when its token couldn't be refreshed just now
 * (the student stays signed in): the refresh's own reason, not "session
 * expired".
 */
function refreshUnavailable(
  refreshError: unknown,
  original: AxiosError,
): AxiosError {
  const kind = refreshError instanceof ApiError ? refreshError.kind : null;
  if (kind === 'network')
    return new AxiosError('Network Error', 'ERR_NETWORK', original.config);
  if (kind === 'timeout')
    return new AxiosError('Timeout', 'ECONNABORTED', original.config);
  return new AxiosError(
    'Token refresh failed',
    'ERR_BAD_RESPONSE',
    original.config,
    undefined,
    original.response && { ...original.response, status: 503, data: null },
  );
}

/** 401s here are answers (wrong password, link used), not an expired session. */
const SKIP_REFRESH = ['/auth/'];

export function attachInterceptors(api: ApisauceInstance) {
  api.addAsyncRequestTransform(async request => {
    const tokens = await secureStorage.getTokens();
    // a call made before the session is saved passes its own token (keep it)
    if (
      tokens?.accessToken &&
      request.headers &&
      !request.headers.Authorization
    ) {
      request.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
  });

  api.axiosInstance.interceptors.response.use(
    undefined,
    async (error: AxiosError) => {
      const config = error.config as RetriableConfig | undefined;
      const status = error.response?.status;
      const url = config?.url ?? '';

      if (
        status !== 401 ||
        !config ||
        config._retry ||
        !authHandlers ||
        SKIP_REFRESH.some(path => url.includes(path))
      ) {
        throw error;
      }

      config._retry = true;
      try {
        const accessToken = await refreshOnce();
        config.headers.Authorization = `Bearer ${accessToken}`;
        return api.axiosInstance.request(config);
      } catch (refreshError) {
        logger.warn('[api] token refresh failed', refreshError);
        if (!isSessionOver(refreshError))
          throw refreshUnavailable(refreshError, error);
        authHandlers?.onAuthFailure();
        throw error;
      }
    },
  );

  if (__DEV__) {
    api.addMonitor(res => {
      logger.debug(
        `[api] ${res.config?.method?.toUpperCase()} ${res.config?.url} → ${
          res.status
        }`,
      );
    });
  }
}
