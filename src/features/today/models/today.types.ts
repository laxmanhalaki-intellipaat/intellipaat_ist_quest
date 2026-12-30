import type { ID } from '../../../types/common';

/** Where a Today action leads. The app layer maps each kind to a screen. */
export type TodayTarget =
  /** the quest overview (Quest screen) */
  | { kind: 'quest'; questId: ID }
  | { kind: 'problem'; problemId: ID }
  /** the assignment overview (Assignment screen) */
  | { kind: 'assignment'; assignmentId: ID }
  | { kind: 'mentor' }
  | { kind: 'contestRoom'; contestId: ID }
  | { kind: 'programs' }
  | { kind: 'assessments' }
  /** tab as on the web: "For you" unless given */
  | { kind: 'practice'; tab?: 'for' | 'all' }
  | { kind: 'learn'; skillId?: ID };

export type PlanStepIcon = 'flame' | 'calendar' | 'message';

/** A tag under a plan step: plain grey, or orange (brand / warning on the web). */
export type PlanTag = { label: string; tone: 'plain' | 'or' };

/**
 * One step of "Your plan for today" (same rules as the web app's Today). The
 * first step not done is the current one: orange button with a play icon.
 */
export type PlanStep = {
  id: ID;
  icon: PlanStepIcon;
  title: string;
  description: string;
  /** "4 days streak" · "0 of 2 done" · "Closes 14 Dec 2026, 11:59 pm" · "Due Friday" */
  tags: PlanTag[];
  done: boolean;
  action: { label: string; target: TodayTarget };
};

export type Streak = {
  days: number;
  best: number;
  /** Mon … Sun of this week: kept the streak that day */
  week: boolean[];
  /** 0 = Monday */
  todayIndex: number;
  /** "11:59 PM" */
  deadline: string;
};

export type WeeklyGoal = { done: number; target: number; note: string };

export type ContinueItem = { problemId: ID; title: string; subtitle: string };

/** One of the student's Learn skills. */
export type SkillSummary = {
  id: ID;
  name: string;
  levelsDone: number;
  levels: number;
  /** 0 – 1 */
  progress: number;
  started: boolean;
  /** every level is done */
  done: boolean;
  /** "Python Foundations (3 of 6 exercises)": only the skill being worked on */
  now: string | null;
};

export type ComingUpItem = {
  id: ID;
  /** "Now" / "Wed" */
  dayLabel: string;
  /** "LIVE" / "9" */
  dateLabel: string;
  live: boolean;
  title: string;
  subtitle: string;
  action: { label: string; primary: boolean; target: TodayTarget };
};

export type MentorNote = {
  id: ID;
  mentorName: string;
  mentorInitials: string;
  /** "2 h ago" */
  ago: string;
  /** what the note is about: "Hostel Room Allocation" */
  topic: string;
  text: string;
  read: boolean;
  /** opens the thread the note belongs to */
  problemId: ID | null;
};

export type TodayDashboard = {
  /** "Monday, 7 December" */
  dateLabel: string;
  firstName: string;
  /** "Aarav Mehta" (greeting) */
  fullName: string;
  plan: PlanStep[];
  streak: Streak;
  /** the assignment due next; null (card hidden) when there is none */
  weeklyGoal: WeeklyGoal | null;
  continueItem: ContinueItem | null;
  skills: SkillSummary[];
  comingUp: ComingUpItem[];
  mentorNote: MentorNote | null;
};
