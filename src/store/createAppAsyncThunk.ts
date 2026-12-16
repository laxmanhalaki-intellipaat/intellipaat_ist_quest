import { createAsyncThunk } from '@reduxjs/toolkit';
import type { AppDispatch, RootState } from './types';

/** createAsyncThunk pre-typed with our state, dispatch and string rejectValue. */
export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState;
  dispatch: AppDispatch;
  rejectValue: string;
}>();
