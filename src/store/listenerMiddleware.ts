import { createListenerMiddleware } from '@reduxjs/toolkit';
import { logout } from '@features/auth';
import { secureStorage } from '@services/storage/secureStorage';

export const listenerMiddleware = createListenerMiddleware();

listenerMiddleware.startListening({
  actionCreator: logout,
  effect: async () => {
    await secureStorage.clearTokens();
  },
});
