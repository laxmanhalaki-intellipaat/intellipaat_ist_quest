import { createListenerMiddleware } from '@reduxjs/toolkit';
import { logout } from '@features/auth';
import { secureStorage } from '@services/storage/secureStorage';
import { webSession } from '@services/webSession';

export const listenerMiddleware = createListenerMiddleware();

/** Ending the website session waits at most this long (offline must not block logout). */
const WEB_LOGOUT_TIMEOUT_MS = 4000;

listenerMiddleware.startListening({
  actionCreator: logout,
  effect: async () => {
    await secureStorage.clearTokens();
    // the in-app WebView's own session: server logout (it needs only its own
    // refresh token) and its token; the next WebView opening wipes the rest
    await Promise.race([
      webSession.end(),
      new Promise<void>(resolve => setTimeout(resolve, WEB_LOGOUT_TIMEOUT_MS)),
    ]);
  },
});
