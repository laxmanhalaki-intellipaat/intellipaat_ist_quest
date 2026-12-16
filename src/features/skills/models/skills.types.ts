import type { ID } from '../../../types/common';

/** How a skill's levels open (set by the academic team). */
export type UnlockOrder = 'mixed' | 'inOrder' | 'anyOrder';

export type Topic = {
  name: string;
  /** accepted required problems so far (current level) */
  solved: number;
  required: number;
  /** opens only after the topic above */
  locked: boolean;
  /** an unsolved problem for "Practise" (mastery `practice_problem_id`); '' → the Practice tab */
  practiceProblemId: string;
};

/** Gate details for the level being worked on. */
export type CurrentLevelGates = {
  /** "18 of 24 problems solved"; null → "Keep going on the topics below" */
  practiceProgress: string | null;
  /** "24 Nov" when the topic quiz of the current level is already passed */
  quizPassedOn: string | null;
};

export type SkillUnlock = {
  title: string;
  note: string;
  ready: boolean;
};

export type Skill = {
  id: ID;
  /** "Python" */
  name: string;
  /** "Python Programming" */
  fullName: string;
  /** verified level 0 – 6 */
  level: number;
  /** semester goal level */
  goal: number;
  /** data colour of the skill (swatch) */
  color: string;
  /** next step for the current level */
  next: string;
  /** "6 practice problems left before the L3 test unlocks" */
  left: string;
  /** problem opened by "Start practising" / "Practise"; "" → the Practice tab */
  practiceProblemId: ID;
  /** level names from the server (L1 – L6); the prototype names when absent */
  levelNames?: string[];
  /** the server's steps to verify the level being worked on (replaces the 4 template gates) */
  steps?: Gate[];
  /** topics of the level being worked on */
  topics: Topic[];
  gates: CurrentLevelGates;
  /** 0 – 100 progress to the next level */
  progressPct: number;
  /** "About 9 hours left · +200 XP when verified" */
  progressNote: string;
  /** "About this goal" values, worded like the web app */
  goalInfo: {
    /** "L2 Practitioner", "Exempt" or "Not set" */
    goal: string;
    /** "24 Dec 2026"; null hides the row */
    due: string | null;
    /** "At risk", "On track", "Overdue", "Goal reached", "No goal set" */
    status: string;
  };
  unlockOrder: UnlockOrder;
  unlocks: SkillUnlock[];
  /** suggested starting level from the latest "Find my level" (null if none) */
  suggestedLevel: number | null;
};

export type GateStatus = 'done' | 'now' | 'locked';

export type Gate = {
  title: string;
  status: GateStatus;
  detail: string;
  help: string;
};

export type TopicRow = Topic & {
  /** solved count shown for the selected level */
  shown: number;
  done: boolean;
  lockedForLevel: boolean;
};

/** A suggested starting level from "Find my level" (never a verified level). */
export type DiagnosticSuggestion = {
  /** the Learn skill (mastery key), when the skill is in mastery */
  skillId: ID | null;
  skill: string;
  level: number;
  /** "Beginner" */
  levelLabel: string | null;
  /** score per level: "L1 1/2 · L2 0/2 · L3 0/1" */
  detail: string;
  /** "Low confidence" when the server isn't sure (few answers), else null */
  confidenceNote: string | null;
};

/**
 * GET /quest/diagnostic for the "Find my level" screen.
 * open: can start · running: an attempt is open · done: submitted (suggestions)
 * notOpen / closed: outside the window · blocked: the server says no · none: no check open
 */
export type Diagnostic = {
  state:
    | 'open'
    | 'running'
    | 'done'
    | 'notOpen'
    | 'closed'
    | 'blocked'
    | 'none';
  /** the paper's assessment id (the attempt screen's key) */
  assessmentId: ID | null;
  title: string;
  /** instruction paragraphs */
  instructions: string[];
  durationMinutes: number;
  questions: number;
  maxAttempts: number;
  /** "Python", "SQL" */
  skills: string[];
  /** "Open until 13 Feb 2027" · "Opens 8 Dec 2026" */
  windowLabel: string;
  /** shown when blocked */
  blockedMessage: string | null;
  suggestions: DiagnosticSuggestion[];
};
