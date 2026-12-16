import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BoardPrivacy } from '../models/progress.types';

/**
 * Leaderboard privacy as the server last sent it (GET/PUT /rewards/me/privacy),
 * kept so the switches show at once on the next visit.
 */
export type ProgressState = { privacy: BoardPrivacy | null };

const initialState: ProgressState = { privacy: null };

const slice = createSlice({
  name: 'progress',
  initialState,
  reducers: {
    privacyLoaded(state, { payload }: PayloadAction<BoardPrivacy>) {
      state.privacy = payload;
    },
  },
});

export const { privacyLoaded } = slice.actions;
export const progressReducer = slice.reducer;
