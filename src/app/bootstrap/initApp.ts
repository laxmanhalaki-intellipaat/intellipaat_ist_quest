import { featureFlags } from '@config/featureFlags';
import { logout } from '@features/auth';
import {
  configureAuthHandlers,
  configureIstAuth,
  refreshSession,
} from '@services/api';
import { secureStorage } from '@services/storage/secureStorage';
import type { AppStore } from '@store';
import { enableMockApi } from './mockApi';

/** Runs once on startup: wire cross-layer callbacks, push token, remote config… */
export function initApp(store: AppStore) {
  if (featureFlags.mockApi) {
    enableMockApi();
  }

  configureAuthHandlers({
    refresh: () => refreshSession(),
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
