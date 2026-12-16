import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemePreference = 'system' | 'light' | 'dark';

export type PreferencesState = {
  theme: ThemePreference;
  /** the first-launch intro slides were finished or skipped on this device */
  onboardingSeen?: boolean;
};

const initialState: PreferencesState = {
  theme: 'system',
  onboardingSeen: false,
};

/** Device-level settings — persisted and kept across logout. */
const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    themePreferenceChanged(state, action: PayloadAction<ThemePreference>) {
      state.theme = action.payload;
    },
    onboardingFinished(state) {
      state.onboardingSeen = true;
    },
  },
});

export const { themePreferenceChanged, onboardingFinished } =
  preferencesSlice.actions;
export const preferencesReducer = preferencesSlice.reducer;
