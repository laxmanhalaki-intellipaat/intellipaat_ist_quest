import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@store/types';

/**
 * Things the student did in this session that the (future) API will own:
 * registrations, waitlists, reminders, referrals, appeals,
 * outside-hackathon claims. Screens merge these over the fetched data.
 */
export type CompeteState = {
  registered: Record<string, true>;
  waitlisted: Record<string, true>;
  reminders: Record<string, true>;
  /** "hackathonId:programKey" */
  referrals: Record<string, true>;
  /** "contestId:about" */
  appeals: string[];
  outsideClaim: string | null;
};

export const initialCompeteState: CompeteState = {
  registered: {},
  waitlisted: {},
  reminders: {},
  referrals: {},
  appeals: [],
  outsideClaim: null,
};

const slice = createSlice({
  name: 'compete',
  initialState: initialCompeteState,
  reducers: {
    registered(state, { payload }: PayloadAction<string>) {
      state.registered[payload] = true;
    },
    waitlistToggled(state, { payload }: PayloadAction<string>) {
      if (state.waitlisted[payload]) delete state.waitlisted[payload];
      else state.waitlisted[payload] = true;
    },
    reminderSet(state, { payload }: PayloadAction<string>) {
      state.reminders[payload] = true;
    },
    referralRequested(
      state,
      { payload }: PayloadAction<{ hackathonId: string; key: string }>,
    ) {
      state.referrals[`${payload.hackathonId}:${payload.key}`] = true;
    },
    appealSent(
      state,
      { payload }: PayloadAction<{ contestId: string; about: string }>,
    ) {
      state.appeals.push(`${payload.contestId}:${payload.about}`);
    },
    outsideClaimed(state, { payload }: PayloadAction<string>) {
      state.outsideClaim = payload;
    },
  },
});

export const {
  registered,
  waitlistToggled,
  reminderSet,
  referralRequested,
  appealSent,
  outsideClaimed,
} = slice.actions;
export const competeReducer = slice.reducer;

export const selectCompete = (state: RootState) => state.compete;
