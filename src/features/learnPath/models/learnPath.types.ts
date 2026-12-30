/** Learning paths ("Learn" on the web, ist-legacy /lp/*): app models. */

export type LpKind =
  | 'video'
  | 'text'
  | 'pdf'
  | 'mcq'
  | 'code'
  | 'skip'
  | string;

export type LpBadge = { name: string; color: string };

export type LpNextBadge = LpBadge & {
  current: number;
  threshold: number;
  /** "3 of 7 streak days" */
  progressLabel: string;
  /** 0 – 1 */
  progress: number;
};

export type LpDifficulty = {
  key: string;
  name: string;
  completed: number;
  total: number;
};

/** GET /lp/dashboard */
export type LpHome = {
  level: {
    number: number;
    title: string;
    currentXp: number;
    requiredXp: number;
    /** 0 – 1 */
    progress: number;
  };
  totalXp: number;
  weeklyXp: number;
  streak: { current: number; best: number };
  next: { id: number; title: string; minutes: number; xp: number } | null;
  currentSubject: {
    id: number;
    pathId: number;
    name: string;
    completed: number;
    total: number;
    /** 0 – 1 */
    progress: number;
    difficulties: LpDifficulty[];
  } | null;
  comingUp: { name: string; lockMessage: string }[];
  badges: LpBadge[];
  nextBadges: LpNextBadge[];
  /** "You're #2 of 3 this semester · top 67%" */
  rankLine: string | null;
  comeback: { xp: number | null; message: string | null } | null;
};

/** GET /lp/paths: one of the student's skills; its subjects are the levels */
export type LpPath = {
  id: number;
  name: string;
  description: string;
  completedSubjects: number;
  subjectCount: number;
  /** 0 – 100 */
  percent: number;
  isAssigned: boolean;
  hasProgress: boolean;
};

/** One level of a skill. */
export type LpSubjectRow = {
  id: number;
  /** level number shown to the student (can have gaps) */
  no: number;
  /** an optional level beside the main ones */
  extra: boolean;
  name: string;
  description: string;
  completed: number;
  total: number;
  percent: number;
  locked: boolean;
  lockMessage: string | null;
};

/** GET /lp/journey: a skill and its levels */
export type LpJourney = {
  /** null when the server has no skill for the student */
  path: {
    id: number;
    name: string;
    description: string;
    semester: string | null;
  } | null;
  subjects: LpSubjectRow[];
};

export type LpExerciseStatus = 'done' | 'todo' | 'locked' | 'skipped';

export type LpExerciseRow = {
  id: number;
  title: string;
  kind: LpKind;
  minutes: number;
  baseXp: number;
  earnedXp: number;
  status: LpExerciseStatus;
};

export type LpLevel = {
  key: string;
  name: string;
  completed: number;
  total: number;
  /** 0 – 1 */
  progress: number;
  locked: boolean;
  lockMessage: string | null;
  exercises: LpExerciseRow[];
};

/** GET /lp/journey/{subjectId} */
export type LpSubject = {
  id: number;
  name: string;
  pathId: number;
  /** exercises can be done in any order */
  openAll: boolean;
  levels: LpLevel[];
};

/** contentHtml as plain blocks: paragraphs, link buttons, videos. */
export type LpContentBlock =
  | { type: 'text'; text: string }
  | { type: 'link'; label: string; url: string }
  | { type: 'video'; title: string; url: string };

/** GET /lp/exercise/{id} */
export type LpExercise = {
  id: number;
  title: string;
  kind: LpKind;
  pathId: number;
  subjectId: number;
  subjectName: string;
  levelName: string;
  minutes: number;
  baseXp: number;
  earnedXp: number;
  completed: boolean;
  pdfUrl: string | null;
  labId: number | null;
  quizId: number | null;
  content: LpContentBlock[];
};

export type LpQuestion = {
  id: number;
  text: string;
  options: string[];
  multiple: boolean;
  selected: number[];
  correct: number[];
  isCorrect: boolean | null;
};

/** GET/POST /lp/mcq/{exerciseId} */
export type LpQuiz = {
  title: string;
  description: string | null;
  showAnswers: boolean;
  questions: LpQuestion[];
  result: {
    correct: number;
    total: number;
    percent: number;
    xp: number;
  } | null;
  /** percent needed to pass; 0 = any score, one submission */
  passPercent: number;
  /** null before the first submission */
  passed: boolean | null;
  /** submitted and not passed, with another try allowed */
  canRetry: boolean;
  /** null = until passed */
  triesLeft: number | null;
};

export type LpLedgerEntry = {
  key: string;
  amount: number;
  label: string;
  detail: string | null;
  /** "14 Dec · 11:35 AM" (India time) */
  date: string;
};

export type LpLedger = { total: number; entries: LpLedgerEntry[] };

export type LpBoardRow = {
  rank: number;
  name: string;
  className: string | null;
  score: number;
  isMe: boolean;
};

/** /lp/leaderboard/overall and /weekly */
export type LpBoard = {
  title: string;
  rangeLabel: string | null;
  weekOffset: number;
  canGoBack: boolean;
  canGoForward: boolean;
  /** "#2 of 3 · 223 XP to #1" */
  summary: string;
  rows: LpBoardRow[];
  unranked: string[];
};
