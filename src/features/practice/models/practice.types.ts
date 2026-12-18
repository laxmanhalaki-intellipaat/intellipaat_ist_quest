import type { ID } from '../../../types/common';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
/** solved · tried (submitted, not accepted yet) · new */
export type ProblemStatus = 'solved' | 'tried' | 'new';
/** Short skill name from the server ("Python", "DSA" for "Data Structures and Algorithms"). */
export type SkillName = string;

export type Problem = {
  id: ID;
  title: string;
  difficulty: Difficulty;
  skill: SkillName;
  /** "L2" */
  level: string;
  topic: string;
  status: ProblemStatus;
  minutes: number;
  /** the server's tags as sent ("arrays", "dynamic-programming"): the row subtitle, as on the web */
  tags: string[];
  /** "stdio": the subtitle when there are no tags */
  problemType: string;
};

export type PickIcon = 'calendar' | 'flame' | 'target';

/** Where a "For you" card leads on the phone. */
export type PickAction =
  /** the assignment overview (Assignment screen) */
  | { kind: 'assignment'; assignmentId: ID }
  /** the Daily quests tab */
  | { kind: 'quest' }
  | { kind: 'problem'; problemId: ID };

/**
 * A "For you" card, built with the web app's rules: up to 2 assignments,
 * today's open quest, then one new problem while there are fewer than 3.
 */
export type Pick = {
  key: string;
  icon: PickIcon;
  /** "Task from your mentor" · "Counts for today's quest" · "Something new to try" */
  kicker: string;
  title: string;
  /** "1 of 3 solved" · "0 of 2 done" · "graphs · bfs" (after the difficulty) */
  meta: string;
  /** new problem cards: the coloured difficulty before `meta` */
  difficulty?: Difficulty;
  /** grey badges: "Due 18 Dec 2026, 11:59 pm" · "Keeps your streak" */
  tags: string[];
  /** "Open task" · "Open quest" · "Solve problem" */
  cta: string;
  action: PickAction;
};

export type QuestIcon = 'zap' | 'layers' | 'bug' | 'db';
export type QuestTone = 'primary' | 'secondary' | 'danger' | 'success';

export type Quest = {
  id: ID;
  title: string;
  /** "Daily" · "Weekly" · "Debugging" · "SQL" */
  kind: string;
  icon: QuestIcon;
  tone: QuestTone;
  /** "Ends tonight, 11:59 PM" */
  due: string;
  xp: number;
  solved: number;
  total: number;
  /** set by the mentor: must be done */
  required: boolean;
  /** its window is open now (upcoming quests can be viewed, not played) */
  open: boolean;
};

/** The progress pill: "Not started" · "In progress" · "Completed" · "Missed" */
export type ProblemSetStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'missed';

/** One problem of a quest or an assignment (the overview's problem list). */
export type SetProblem = {
  id: ID;
  title: string;
  difficulty: Difficulty;
  solved: boolean;
  /** assignments: not required to finish it */
  optional: boolean;
};

/**
 * A set of problems on its own page (web: a quest or an assignment): title,
 * window / due date, description, "x/y solved" with its status, problems.
 */
export type ProblemSet = {
  id: ID;
  title: string;
  /** quest: "18 Dec 2026, 12:00 am – 18 Dec 2026, 11:59 pm"; assignment: "Due 18 Dec 2026, 11:59 pm" (India time) */
  subtitle: string;
  description: string | null;
  solved: number;
  total: number;
  status: ProblemSetStatus;
  /** "Not started" */
  statusLabel: string;
  /** problems can be opened (quest: the window is open) */
  open: boolean;
  /** a line above the problems (not open yet, ended, past due); null when none */
  note: string | null;
  problems: SetProblem[];
};

export type CalendarDayState = 'qualified' | 'today' | 'holiday' | 'open';

export type StreakCalendar = {
  /** "December 2026" */
  monthLabel: string;
  /** empty cells before day 1 (week starts Monday) */
  leadingBlanks: number;
  days: { day: number; state: CalendarDayState }[];
  currentStreak: number;
  bestStreak: number;
  questsCompleted: number;
};

export type PracticeOverview = {
  problems: Problem[];
  /** "For you" cards (web rules) */
  picks: Pick[];
  /** "Daily quests" tab badge: open quests not missed or expired (web) */
  openQuestCount: number;
  quests: Quest[];
  calendar: StreakCalendar;
  /** problem ids saved for later (server copy) */
  bookmarks: ID[];
};

export type PracticeTabKey = 'for' | 'all' | 'quests' | 'saved';

export type ProblemFilters = {
  query: string;
  difficulty: Difficulty | '';
  skill: SkillName | '';
};
