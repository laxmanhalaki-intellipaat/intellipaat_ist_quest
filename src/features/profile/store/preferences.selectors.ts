import type { RootState } from '@store/types';

export const selectThemePreference = (state: RootState) =>
  state.preferences.theme;

export const selectOnboardingSeen = (state: RootState) =>
  state.preferences.onboardingSeen === true;
