import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@store/types';

/**
 * Programs state kept on the phone. Applications, weekly reports, pull
 * requests and review responses go to the API (see programs.api.ts).
 */
export type ProgramsState = {
  /** taskId → replies sent on that task (ProgramTaskScreen) */
  taskReplies: Record<string, string[]>;
};

export const initialProgramsState: ProgramsState = {
  taskReplies: {},
};

const slice = createSlice({
  name: 'programs',
  initialState: initialProgramsState,
  reducers: {
    taskReplySent(
      state,
      { payload }: PayloadAction<{ taskId: string; text: string }>,
    ) {
      (state.taskReplies[payload.taskId] ??= []).push(payload.text);
    },
  },
});

export const { taskReplySent } = slice.actions;
export const programsReducer = slice.reducer;

export const selectPrograms = (state: RootState) => state.programs;
