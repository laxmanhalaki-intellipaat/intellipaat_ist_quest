import type { ID } from '../../../types/common';

export type AssessmentStatus = 'open' | 'upcoming' | 'locked';

/** A paper on the To do tab (prototype `AS`). */
export type Assessment = {
  id: ID;
  title: string;
  /** "Checkpoint", "Semester", "Level test" */
  kind: string;
  status: AssessmentStatus;
  /** "Open until Wed 9 Dec, 6:00 PM IST" */
  window: string;
  /** ["30 min", "2 sections · 12 questions", "1 attempt"] */
  meta: string[];
  /** locked: what's left before it opens ("6 practice problems left") */
  lockedReason: string | null;
  /** the server has an open attempt (maybe started on another device) */
  inProgress: boolean;
  /** locked: the skill to work on in Learn */
  skillId: ID | null;
  /** timer length once started */
  durationMin: number;
  /** "Before you start" rules (open papers) */
  rules: string[];
  /** a "Find my level" paper: opens in its own question layout */
  diagnostic: boolean;
};

export type ResultTone = 'success' | 'warning' | 'danger' | 'neutral';

/** A row on the Completed tab. */
export type CompletedAssessment = {
  id: ID;
  title: string;
  /** "14 Oct" */
  date: string;
  /** "Qualified · 78%" / "Result not released yet" */
  result: string;
  note: string;
  tone: ResultTone;
  /** released results open the result sheet */
  resultId: ID | null;
  /** "Find my level": no pass or fail; the row opens the suggested levels */
  diagnostic?: boolean;
};

/** Released result (prototype `RES`). */
export type AssessmentResult = {
  id: ID;
  title: string;
  date: string;
  /** percent */
  score: number;
  /** percent; null when the server doesn't send one */
  passMark: number | null;
  qualified: boolean;
  /** "31 of 40 correct" */
  questions: string;
  /** "52 of 60 min" */
  time: string;
  /** empty → the "By topic" block is hidden */
  topics: { name: string; score: number }[];
  /** "" → the note block is hidden */
  facultyNote: string;
  /** qualified: verified + Passport; not yet: when the retake opened */
  outcome: string;
  next: { label: string; target: 'learn' | 'practice' };
};

export type PaperSection = {
  letter: string;
  name: string;
  from: number;
  to: number;
};

export type PaperQuestion = {
  id: ID;
  text: string;
  /** code shown in a monospace block */
  code: string | null;
  options: string[];
  /** the server's option keys ("a", "b"…), in the same order as `options` */
  optionKeys: string[];
  /**
   * false: a type the app doesn't answer (only single choice is answered
   * here; multi-choice, number, text and coding questions are answered on
   * the web).
   */
  answerable: boolean;
};

/** The question paper of an attempt (prototype `AQ` + `SECS`). */
export type Paper = {
  assessmentId: ID;
  title: string;
  durationMin: number;
  sections: PaperSection[];
  questions: PaperQuestion[];
  /** the paper's instructions, one line each */
  rules: string[];
};

/** An attempt as the server has it (start, resume or reload). */
export type AttemptSession = {
  attemptId: number;
  paper: Paper;
  /** epoch ms on the phone's clock (corrected with the server's time) */
  endsAt: number;
  submitted: boolean;
  /** question index → option index, as saved on the server */
  answers: Record<number, number>;
};
