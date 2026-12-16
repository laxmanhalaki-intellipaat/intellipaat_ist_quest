import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Language } from '../models/codeLab.types';

export type ProblemProgress = {
  /** submissions made (any verdict) */
  tried: number;
  /** highest hint step revealed: 0 none · 1 hint 1 · 2 hint 2 · 3 editorial */
  hintsShown: number;
  solved: boolean;
};

export type CodeLabState = {
  /** `${problemId}:${language}` → code */
  drafts: Record<string, string>;
  /** last language picked for stdin problems */
  language: Exclude<Language, 'sql'>;
  progress: Record<string, ProblemProgress>;
};

const initialState: CodeLabState = {
  drafts: {},
  language: 'python',
  progress: {},
};

export const draftKey = (problemId: string, language: Language) =>
  `${problemId}:${language}`;

const ensure = (state: CodeLabState, id: string) =>
  (state.progress[id] ??= { tried: 0, hintsShown: 0, solved: false });

const slice = createSlice({
  name: 'codeLab',
  initialState,
  reducers: {
    /** Seeds progress from the server copy the first time a problem opens. */
    problemOpened(
      state,
      action: PayloadAction<{
        problemId: string;
        tried: number;
        solved: boolean;
      }>,
    ) {
      const { problemId, tried, solved } = action.payload;
      const p = ensure(state, problemId);
      p.tried = Math.max(p.tried, tried);
      p.solved = p.solved || solved;
    },
    draftChanged(
      state,
      action: PayloadAction<{
        problemId: string;
        language: Language;
        code: string;
      }>,
    ) {
      const { problemId, language, code } = action.payload;
      state.drafts[draftKey(problemId, language)] = code;
    },
    draftReset(
      state,
      action: PayloadAction<{ problemId: string; language: Language }>,
    ) {
      delete state.drafts[
        draftKey(action.payload.problemId, action.payload.language)
      ];
    },
    languageChanged(state, action: PayloadAction<Language>) {
      if (action.payload !== 'sql') state.language = action.payload;
    },
    hintShown(
      state,
      action: PayloadAction<{ problemId: string; step: number }>,
    ) {
      const p = ensure(state, action.payload.problemId);
      p.hintsShown = Math.max(p.hintsShown, action.payload.step);
    },
    submitted(
      state,
      action: PayloadAction<{ problemId: string; accepted: boolean }>,
    ) {
      const p = ensure(state, action.payload.problemId);
      p.tried += 1;
      if (action.payload.accepted) p.solved = true;
    },
  },
});

export const {
  problemOpened,
  draftChanged,
  draftReset,
  languageChanged,
  hintShown,
  submitted,
} = slice.actions;
export const codeLabReducer = slice.reducer;
