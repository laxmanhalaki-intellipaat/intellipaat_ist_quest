import type { RootState } from '@store/types';

export const selectAccount = (s: RootState) => s.profile.account;
export const selectProfile = (s: RootState) => s.profile.me;
export const selectIstUser = (s: RootState) => s.profile.ist;
/** LearnPath menu: hidden until checkIstUser says the student is on a path. */
export const selectHasLearningPath = (s: RootState) =>
  s.profile.ist.data?.hasLearningPath ?? false;
