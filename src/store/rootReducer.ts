import { combineReducers, type UnknownAction } from '@reduxjs/toolkit';
import { assessmentsReducer } from '@features/assessments';
import { authReducer, logout } from '@features/auth';
import { codeLabReducer } from '@features/codeLab';
import { competeReducer } from '@features/compete';
import { mentorReducer } from '@features/mentor';
import { notificationsReducer } from '@features/notifications';
import { practiceReducer } from '@features/practice';
import { preferencesReducer, profileReducer } from '@features/profile';
import { programsReducer } from '@features/programs';
import { progressReducer } from '@features/progress';
import { todayReducer } from '@features/today';

/** One slice per feature; new modules add theirs here as they are built. */
const appReducer = combineReducers({
  auth: authReducer,
  preferences: preferencesReducer,
  profile: profileReducer,
  today: todayReducer,
  practice: practiceReducer,
  codeLab: codeLabReducer,
  assessments: assessmentsReducer,
  compete: competeReducer,
  programs: programsReducer,
  mentor: mentorReducer,
  progress: progressReducer,
  notifications: notificationsReducer,
});

export type AppReducerState = ReturnType<typeof appReducer>;

/** Slices that belong to the device, not the user — they survive logout. */
const KEEP_ON_LOGOUT = ['preferences'] as const;

/** Resets all user state on logout. */
export const rootReducer = (
  state: AppReducerState | undefined,
  action: UnknownAction,
) => {
  if (logout.match(action)) {
    const fresh = appReducer(undefined, action);
    if (!state) return fresh;
    const kept = Object.fromEntries(
      KEEP_ON_LOGOUT.map(key => [key, state[key]]),
    );
    return { ...fresh, ...kept } as AppReducerState;
  }
  return appReducer(state, action);
};
