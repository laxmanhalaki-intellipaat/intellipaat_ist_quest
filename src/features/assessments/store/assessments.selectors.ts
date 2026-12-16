import type { RootState } from '@store/types';

export const selectAttempt = (id: string) => (state: RootState) =>
  state.assessments.attempts[id] ?? null;

export const selectAttempts = (state: RootState) => state.assessments.attempts;
