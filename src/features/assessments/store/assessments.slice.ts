import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * One attempt, kept so leaving and coming back resumes the same paper. The
 * server keeps the attempt (answers, end time); this adds the screen state.
 */
export type Attempt = {
  /** the server's attempt id */
  attemptId: number;
  /** epoch ms */
  startedAt: number;
  /** epoch ms; the timer keeps running while away */
  endsAt: number;
  /** question on screen */
  index: number;
  /** question index → option index */
  answers: Record<number, number>;
  flags: Record<number, boolean>;
  /** left with Exit (or the app went to the background): "Welcome back" on return */
  away: boolean;
  /** times the app went to the background during the attempt (reviewed by a person) */
  appSwitches: number;
  /** epoch ms; set once submitted (by the student or when time ran out) */
  submittedAt: number | null;
  timedOut: boolean;
};

export type AssessmentsState = { attempts: Record<string, Attempt> };

const initialState: AssessmentsState = { attempts: {} };

type WithId<T = object> = PayloadAction<{ id: string } & T>;

const slice = createSlice({
  name: 'assessments',
  initialState,
  reducers: {
    /**
     * The server started, resumed or reloaded the attempt. The same attempt
     * keeps its screen state and the answers picked here (they win over the
     * server's, which may lag behind an autosave); a new attempt id starts
     * fresh.
     */
    attemptLoaded(
      state,
      {
        payload,
      }: WithId<{
        attemptId: number;
        endsAt: number;
        answers: Record<number, number>;
        submitted: boolean;
        now: number;
      }>,
    ) {
      const a = state.attempts[payload.id];
      if (a && a.attemptId === payload.attemptId) {
        a.endsAt = payload.endsAt;
        a.answers = { ...payload.answers, ...a.answers };
        if (payload.submitted && a.submittedAt == null) {
          a.submittedAt = payload.now;
          a.away = false;
        }
        return;
      }
      state.attempts[payload.id] = {
        attemptId: payload.attemptId,
        startedAt: payload.now,
        endsAt: payload.endsAt,
        index: 0,
        answers: { ...payload.answers },
        flags: {},
        away: false,
        appSwitches: 0,
        submittedAt: payload.submitted ? payload.now : null,
        timedOut: false,
      };
    },
    questionShown(state, { payload }: WithId<{ index: number }>) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) a.index = payload.index;
    },
    answerChosen(
      state,
      { payload }: WithId<{ index: number; option: number }>,
    ) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) a.answers[payload.index] = payload.option;
    },
    flagToggled(state, { payload }: WithId<{ index: number }>) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) a.flags[payload.index] = !a.flags[payload.index];
    },
    attemptLeft(state, { payload }: WithId) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) a.away = true;
    },
    appSwitched(state, { payload }: WithId) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) {
        a.appSwitches += 1;
        a.away = true;
      }
    },
    welcomeDismissed(state, { payload }: WithId) {
      const a = state.attempts[payload.id];
      if (a) a.away = false;
    },
    attemptSubmitted(
      state,
      { payload }: WithId<{ now: number; timedOut?: boolean }>,
    ) {
      const a = state.attempts[payload.id];
      if (a && !a.submittedAt) {
        a.submittedAt = payload.now;
        a.timedOut = !!payload.timedOut;
        a.away = false;
      }
    },
  },
});

export const {
  attemptLoaded,
  questionShown,
  answerChosen,
  flagToggled,
  attemptLeft,
  appSwitched,
  welcomeDismissed,
  attemptSubmitted,
} = slice.actions;
export const assessmentsReducer = slice.reducer;
