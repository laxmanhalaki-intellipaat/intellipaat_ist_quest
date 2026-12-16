import type { RootState } from '@store/types';

export const selectAuth = (state: RootState) => state.auth;
export const selectIsLoggedIn = (state: RootState) => state.auth.isLoggedIn;
export const selectUser = (state: RootState) => state.auth.user;
export const selectAccess = (state: RootState) => state.auth.access;
export const selectAccessMessage = (state: RootState) =>
  state.auth.accessMessage ?? null;
export const selectStartAt = (state: RootState) => state.auth.startAt;
/** Signed in but Quest isn't open for them (not eligible / paused). */
export const selectAccessBlocked = (state: RootState) =>
  state.auth.isLoggedIn &&
  state.auth.access != null &&
  state.auth.access !== 'active';
