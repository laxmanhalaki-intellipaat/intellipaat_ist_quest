import { create } from 'apisauce';
import { env } from '@config/env';
import { featureFlags } from '@config/featureFlags';
import { logout } from '@features/auth';
import {
  configureAuthHandlers,
  configureIstAuth,
  endpoints,
  handleResponse,
} from '@services/api';
import type { AuthTokensDto } from '@services/api/quest';
import { secureStorage } from '@services/storage/secureStorage';
import type { AppStore } from '@store';
import { enableMockApi } from './mockApi';

/** Separate client so the refresh call never goes through the 401 interceptor. */
const refreshClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
});

/** Runs once on startup: wire cross-layer callbacks, push token, remote config… */
export function initApp(store: AppStore) {
  if (featureFlags.mockApi) {
    enableMockApi();
  }

  configureAuthHandlers({
    refresh: async () => {
      const current = await secureStorage.getTokens();
      if (!current?.refreshToken) throw new Error('No refresh token');
      // ist-core rotates the refresh token: save the new pair every time.
      // istc_refresh_rotated (another device used it) → throws → logout.
      const dto = handleResponse(
        await refreshClient.post<AuthTokensDto>(endpoints.auth.refresh, {
          refresh_token: current.refreshToken,
        }),
      );
      await secureStorage.setTokens({
        accessToken: dto.access_token,
        refreshToken: dto.refresh_token,
      });
      return dto.access_token;
    },
    onAuthFailure: () => store.dispatch(logout()),
  });

  // Legacy IST mobile APIs (form posts with user_id + auth_key). Only the
  // public app-status call is left on them; Quest uses the Bearer token.
  configureIstAuth({
    getCredentials: async () => {
      const user = store.getState().auth.user;
      const tokens = await secureStorage.getTokens();
      return user && tokens?.accessToken
        ? { userId: user.id, authKey: tokens.accessToken }
        : null;
    },
    onAuthFailure: () => store.dispatch(logout()),
  });
}
