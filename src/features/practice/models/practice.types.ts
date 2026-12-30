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

export type PracticeTabKey =
  | 'for'
  | 'all'
  | 'topics'
  | 'assignments'
  | 'quests'
  | 'saved'
  | 'submissions';

/** A card with a progress bar: a topic, or a problem set inside one. */
export type TopicCardData = {
  id: ID;
  title: string;
  description: string | null;
  /** "5 problem sets · 7 problems · 7 solved" */
  facts: string;
  /** 0 – 1 */
  progress: number;
  /** "7 of 7 solved" (screen readers) */
  progressLabel: string;
};

export type TopicDetail = {
  title: string;
  /** "5 problem sets · 7 of 7 problems solved" */
  subtitle: string;
  description: string | null;
  sets: TopicCardData[];
};

/** One problem set of a topic: its problems, in any order. */
export type TopicSet = {
  title: string;
  /** "Python": the back link */
  topicTitle: string;
  /** "1 of 2 problems solved" */
  subtitle: string;
  description: string | null;
  problems: Problem[];
};

export type StatusTone = 'success' | 'warning' | 'danger' | 'brand' | 'neutral';

/** A card of the Assignments tab. */
export type AssignmentItem = {
  id: ID;
  title: string;
  /** "Completed" · "Closed" · "Late" · "In progress" · "New" */
  status: string;
  tone: StatusTone;
  /** "3 of 3 solved · due 18 Dec 2026, 11:59 pm" */
  meta: string;
  done: boolean;
};

/** A row of the My submissions tab. */
export type SubmissionItem = {
  id: ID;
  title: string;
  /** "Accepted" · "Wrong answer" · "In queue" */
  verdict: string;
  tone: StatusTone;
  /** "#255 · mini quest · python" */
  meta: string;
  /** "30 Dec 2026, 3:59 pm" */
  when: string;
};

export type SubmissionPage = { items: SubmissionItem[]; total: number };

/** One submission on its own page. */
export type SubmissionDetail = {
  id: ID;
  title: string;
  verdict: string;
  tone: StatusTone;
  /** Tests, Score, Time / memory, Language, Where, Submitted */
  facts: { label: string; value: string }[];
  compileOutput: string | null;
  code: string | null;
  /** Code Lab params for "Back to problem": the problem with where it was solved */
  problem: {
    problemId: ID;
    mode?: 'quest' | 'contest';
    questId?: ID;
    contestId?: ID;
    assignmentId?: ID;
  };
};

export type ProblemFilters = {
  query: string;
  difficulty: Difficulty | '';
  /** a learning path's id, '' = any skill */
  skillId: string;
  sort: ProblemSort;
};

/** '' = newest first (the server's default) */
export type ProblemSort = '' | 'oldest' | 'easiest' | 'hardest' | 'title';

/** An option of the Skill filter: one of the student's learning paths, as on the web. */
export type SkillOption = { id: string; name: string };
