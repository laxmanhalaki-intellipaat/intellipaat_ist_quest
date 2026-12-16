import type { ApisauceInstance } from 'apisauce';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { secureStorage } from '@services/storage/secureStorage';
import { logger } from '@utils/logger';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

type AuthHandlers = {
  /** Calls the refresh endpoint, stores new tokens, returns the new access token. */
  refresh: () => Promise<string>;
  /** Called when refresh fails, e.g. dispatch(logout()). */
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
