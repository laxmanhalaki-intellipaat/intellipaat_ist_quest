import type { ID } from '../../../types/common';

export type Language = 'python' | 'cpp' | 'java' | 'javascript' | 'c' | 'sql';

/** practice · daily quest · mentor task (assignment) · contest */
export type LabMode = 'practice' | 'quest' | 'assignment' | 'contest';

export type LabExample = { input: string; expected: string; note?: string };

export type LabTable = { name: string; columns: string };

export type Submission = {
  id: ID;
  accepted: boolean;
  language: Language;
  /** "Today, 9:12 AM" */
  when: string;
};

/** A hint or the editorial, released by the server's rules. */
export type LabHint = {
  /** "hint1", "hint2", "editorial" */
  key: string;
  /** "Hint 1" · "Editorial" */
  title: string;
  /** null while locked (the server sends no body until released) */
  text: string | null;
  released: boolean;
  /** "immediate" | "after_attempts" | "after_solve" … */
  releaseRule: string;
  releaseAfterAttempts: number | null;
};

/** Where the problem was opened from (sent on draft, run and submit). */
export type LabContext = {
  type: 'practice' | 'assignment' | 'contest' | 'upsolve' | 'mini_quest';
  id: number | null;
};

export type LabProblem = {
  /** numeric id as a string (the route may have used the slug) */
  id: ID;
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  /** "Arrays", "Hashing" */
  tags: string[];
  /** "2 s" */
  timeLimit: string;
  /** "256 MB" */
  memoryLimit: string;
  /** solved before opening */
  solved: boolean;
  attempted: boolean;
  /** stdin/stdout program or a read-only SQL query */
  kind: 'stdin' | 'sql';
  /** plain text; `**n**` marks a bold variable name */
  statement: string;
  examples: LabExample[];
  /** input format, output format and constraints */
  limits?: { format: string; output?: string; bounds: string };
  /** sql problems (not sent by the API yet) */
  tables?: LabTable[];
  resultColumns?: string[];
  expectedRows?: string[][];
  footnote?: string;
  hints: LabHint[];
  /** false in contests (or when the faculty turned hints off) */
  hintsEnabled: boolean;
  allowCustomInput: boolean;
  languages: Language[];
  /** server labels: "Python 3", "C++" */
  languageLabels: Partial<Record<Language, string>>;
  starters: Partial<Record<Language, string>>;
  context: LabContext;
  /** assignment / quest / contest title, or null in practice */
  contextTitle: string | null;
  /** set when the problem has a deadline here: "Fri 18 Dec, 11:59 PM IST" */
  assignmentDue?: string;
  bookmarked: boolean;
  /** the student's submissions of this problem, newest first */
  submissions: Submission[];
};

export type TestCaseResult = {
  input: string;
  expected: string;
  output: string;
  passed: boolean;
};

export type RunResult =
  | { kind: 'examples'; passed: number; total: number; cases: TestCaseResult[] }
  | { kind: 'custom'; output: string }
  | {
      kind: 'sql';
      matches: boolean;
      columns: string[];
      rows: string[][];
      ms: number;
    };

export type SubmitResult = {
  accepted: boolean;
  /** "accepted" | "wrong_answer" | "time_limit" … */
  verdict: string;
  /** "Wrong answer" */
  verdictLabel: string;
  passed: number;
  total: number;
  /** last test that ran (1-based); equals total when every test ran */
  stoppedAt: number;
  visible: TestCaseResult[];
  /** "35 ms" */
  runtime: string;
  /** "8.8 MB" */
  memory: string;
  /** submitted after the deadline (still counted when the late policy allows) */
  late: boolean;
};

export type HintRow = {
  key: string;
  title: string;
  text: string;
  /** shown while locked or not yet revealed */
  rule: string;
  open: boolean;
  shown: boolean;
};

/** What the editor's Output tab is showing. */
export type LabOutput =
  | { kind: 'running' }
  | { kind: 'run'; result: RunResult; custom: boolean }
  | { kind: 'queued' }
  | { kind: 'checking'; test: number; total: number }
  | { kind: 'submit'; result: SubmitResult };

export type BottomTab = 'input' | 'output' | 'error';
