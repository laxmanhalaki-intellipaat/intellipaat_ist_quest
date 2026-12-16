import type { RootState } from '@store/types';

export const selectToday = (state: RootState) => state.today;
/** Header streak pill: null until Today has loaded once. */
export const selectStreakDays = (state: RootState) =>
  state.today.data?.streak.days ?? null;
/** Header "Ask mentor" dot: an unread mentor note. */
export const selectHasUnreadMentorNote = (state: RootState) =>
  state.today.data?.mentorNote?.read === false;
