import { createSlice } from '@reduxjs/toolkit';
import { getErrorMessage } from '@services/api';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import type { RootState } from '@store/types';
import type { LoadStatus } from '../../../types/common';
import { mentorApi } from '../api/mentor.api';
import type { MentorOverview, MentorThread } from '../models/mentor.types';
import { questionTitle } from '../utils/threadStatus';

export type MentorState = {
  status: LoadStatus;
  data: MentorOverview | null;
  error: string | null;
};

export const initialMentorState: MentorState = {
  status: 'idle',
  data: null,
  error: null,
};

export const fetchMentor = createAppAsyncThunk(
  'mentor/fetch',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await mentorApi.getOverview();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().mentor;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

const threadOf = (state: RootState, id: string) =>
  state.mentor.data?.threads.find(t => t.id === id) ?? null;

/** A write on one thread: the server answers with the whole thread. */
const threadThunk = <A extends { threadId: string }>(
  type: string,
  run: (thread: MentorThread, arg: A) => Promise<MentorThread>,
) =>
  createAppAsyncThunk(type, async (arg: A, { getState, rejectWithValue }) => {
    const thread = threadOf(getState(), arg.threadId);
    if (!thread) return rejectWithValue('This conversation is gone.');
    try {
      return await run(thread, arg);
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  });

/** GET the full conversation (the overview has only the last message). */
export const fetchThread = threadThunk('mentor/fetchThread', t =>
  mentorApi.getThread(t),
);

export const sendReply = threadThunk(
  'mentor/sendReply',
  (t, { text }: { threadId: string; text: string }) => mentorApi.reply(t, text),
);

export const setSolved = threadThunk(
  'mentor/setSolved',
  (t, { solved }: { threadId: string; solved: boolean }) =>
    mentorApi.setSolved(t.serverId, solved),
);

export const submitTask = threadThunk(
  'mentor/submitTask',
  (t, { text }: { threadId: string; text: string }) =>
    mentorApi.submitTask(t.serverId, text),
);

/** POST …/read for the thread's question; shown as read straight away. */
export const markThreadRead = createAppAsyncThunk(
  'mentor/markRead',
  async (threadId: string, { getState, rejectWithValue }) => {
    const qid = threadOf(getState(), threadId)?.questionId;
    if (qid == null) return;
    try {
      await mentorApi.markRead(qid);
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);

/** A new general question; resolves with the new thread. */
export const askQuestion = createAppAsyncThunk(
  'mentor/ask',
  async (text: string, { rejectWithValue }) => {
    try {
      return await mentorApi.ask(questionTitle(text), text);
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);

/** Puts the server's copy of a thread in the list (replaces, or adds a new question first). */
function upsert(state: MentorState, thread: MentorThread) {
  if (!state.data) return;
  const list = state.data.threads;
  const at = list.findIndex(t => t.id === thread.id);
  if (at >= 0) {
    list[at] = thread;
    return;
  }
  const firstQuestion = list.findIndex(t => t.type === 'question');
  list.splice(firstQuestion < 0 ? list.length : firstQuestion, 0, thread);
}

const slice = createSlice({
  name: 'mentor',
  initialState: initialMentorState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchMentor.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMentor.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.data = payload;
      })
      .addCase(fetchMentor.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          action.payload ?? action.error.message ?? 'Something went wrong';
      })
      .addCase(markThreadRead.pending, (state, { meta }) => {
        const t = state.data?.threads.find(x => x.id === meta.arg);
        if (t) t.unread = false;
      })
      .addCase(askQuestion.fulfilled, (state, { payload }) =>
        upsert(state, payload),
      );
    [fetchThread, sendReply, setSolved, submitTask].forEach(thunk =>
      builder.addCase(thunk.fulfilled, (state, { payload }) =>
        upsert(state, payload),
      ),
    );
  },
});

export const mentorReducer = slice.reducer;

export const selectMentor = (state: RootState) => state.mentor;
export const selectMentorThread = (id: string) => (state: RootState) =>
  state.mentor.data?.threads.find(t => t.id === id) ?? null;
/** Threads with a new mentor reply (header mentor icon dot). 0 until loaded. */
export const selectUnreadMentorCount = (state: RootState) =>
  state.mentor.data?.threads.filter(t => t.unread).length ?? 0;
