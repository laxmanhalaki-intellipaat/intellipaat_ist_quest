import { createSlice } from '@reduxjs/toolkit';
import type { LoadStatus } from '../../../types/common';
import type { TodayDashboard } from '../models/today.types';
import { fetchToday, markNoteRead, setPlanStep } from './today.thunks';

export type TodayState = {
  status: LoadStatus;
  data: TodayDashboard | null;
  error: string | null;
};

export const initialTodayState: TodayState = {
  status: 'idle',
  data: null,
  error: null,
};

const todaySlice = createSlice({
  name: 'today',
  initialState: initialTodayState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchToday.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchToday.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.data = payload;
      })
      .addCase(fetchToday.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          action.payload ?? action.error.message ?? 'Something went wrong';
      })
      .addCase(setPlanStep.pending, (state, { meta }) => {
        const step = state.data?.plan[meta.arg.index];
        if (step) step.done = meta.arg.done;
      })
      .addCase(setPlanStep.rejected, (state, { meta }) => {
        const step = state.data?.plan[meta.arg.index];
        if (step) step.done = !meta.arg.done;
      })
      .addCase(markNoteRead.pending, (state, { meta }) => {
        const note = state.data?.mentorNote;
        if (note?.id === meta.arg) note.read = true;
      })
      .addCase(markNoteRead.rejected, (state, { meta }) => {
        const note = state.data?.mentorNote;
        if (note?.id === meta.arg) note.read = false;
      });
  },
});

export const todayReducer = todaySlice.reducer;
