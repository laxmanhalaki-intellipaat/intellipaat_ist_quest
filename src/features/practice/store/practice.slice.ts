import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getErrorMessage } from '@services/api';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import type { LoadStatus } from '../../../types/common';
import { practiceApi } from '../api/practice.api';
import type {
  PracticeOverview,
  ProblemFilters,
} from '../models/practice.types';
import { EMPTY_FILTERS } from '../utils/problems';

export type PracticeState = {
  status: LoadStatus;
  data: PracticeOverview | null;
  error: string | null;
  /** problem id → saved for later */
  bookmarks: Record<string, true>;
  filters: ProblemFilters;
};

const initialState: PracticeState = {
  status: 'idle',
  data: null,
  error: null,
  bookmarks: {},
  filters: EMPTY_FILTERS,
};

export const fetchPractice = createAppAsyncThunk(
  'practice/fetch',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await practiceApi.getOverview();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().practice;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

/** Optimistic: flips on pending, back on failure. */
export const toggleBookmark = createAppAsyncThunk(
  'practice/toggleBookmark',
  async (problemId: string, { getState, rejectWithValue }) => {
    const saved = Boolean(getState().practice.bookmarks[problemId]);
    try {
      await practiceApi.setBookmark(problemId, saved);
      return saved;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);

const flip = (state: PracticeState, id: string) => {
  if (state.bookmarks[id]) delete state.bookmarks[id];
  else state.bookmarks[id] = true;
};

const slice = createSlice({
  name: 'practice',
  initialState,
  reducers: {
    filtersChanged(state, action: PayloadAction<Partial<ProblemFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    filtersCleared(state) {
      state.filters = EMPTY_FILTERS;
    },
    /** Code Lab: an accepted Submit. */
    problemSolved(state, action: PayloadAction<string>) {
      const p = state.data?.problems.find(x => x.id === action.payload);
      if (p) p.status = 'solved';
    },
    /** Code Lab: a Submit that wasn't accepted (new → tried). */
    problemTried(state, action: PayloadAction<string>) {
      const p = state.data?.problems.find(x => x.id === action.payload);
      if (p && p.status === 'new') p.status = 'tried';
    },
    /** Code Lab: an accepted Submit inside a quest. */
    questProgressed(state, action: PayloadAction<string>) {
      const q = state.data?.quests.find(x => x.id === action.payload);
      if (q) q.solved = Math.min(q.total, q.solved + 1);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchPractice.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchPractice.fulfilled, (state, { payload }) => {
        // keep progress made in Code Lab before a refresh came back
        state.status = 'succeeded';
        state.data = payload;
        state.bookmarks = Object.fromEntries(
          payload.bookmarks.map(id => [id, true as const]),
        );
      })
      .addCase(fetchPractice.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          action.payload ?? action.error.message ?? 'Something went wrong';
      })
      .addCase(toggleBookmark.pending, (state, { meta }) =>
        flip(state, meta.arg),
      )
      .addCase(toggleBookmark.rejected, (state, { meta }) =>
        flip(state, meta.arg),
      );
  },
});

export const {
  filtersChanged,
  filtersCleared,
  problemSolved,
  problemTried,
  questProgressed,
} = slice.actions;
export const practiceReducer = slice.reducer;
