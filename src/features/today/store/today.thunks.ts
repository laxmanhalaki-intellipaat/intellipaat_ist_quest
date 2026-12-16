import { getErrorMessage } from '@services/api';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import { todayApi } from '../api/today.api';

export const fetchToday = createAppAsyncThunk(
  'today/fetch',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await todayApi.getDashboard();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().today;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

/** Tick / untick a plan step. Optimistic: the slice flips it on pending, back on failure. */
export const setPlanStep = createAppAsyncThunk(
  'today/setPlanStep',
  async (
    { index, done }: { index: number; done: boolean },
    { rejectWithValue },
  ) => {
    try {
      await todayApi.setPlanStep(index, done);
      return { index, done };
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);

/** Mentor note → "Mark as read" (optimistic). */
export const markNoteRead = createAppAsyncThunk(
  'today/markNoteRead',
  async (noteId: string, { rejectWithValue }) => {
    try {
      await todayApi.markNoteRead(noteId);
      return noteId;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);
