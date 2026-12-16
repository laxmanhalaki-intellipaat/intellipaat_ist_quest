import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit';
import type { AppReducerState } from './rootReducer';
import type { setupStore } from './setupStore';

export type RootState = AppReducerState;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
export type AppThunk<R = void> = ThunkAction<
  R,
  RootState,
  unknown,
  UnknownAction
>;
