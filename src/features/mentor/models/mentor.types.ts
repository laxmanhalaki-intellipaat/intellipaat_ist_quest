import type { ID } from '../../../types/common';

export type ThreadStatus =
  | 'todo'
  | 'review'
  | 'changes'
  | 'done'
  | 'waiting'
  | 'answered'
  | 'solved';

export type MentorMessage = {
  id: ID;
  from: 'me' | 'mentor' | 'system';
  time: string;
  text: string;
};

/** A task the mentor gave, or a question the student asked. */
export type MentorThread = {
  /** "task-2" / "q-1" */
  id: ID;
  type: 'task' | 'question';
  /** the server's task or question id */
  serverId: number;
  /**
   * The question thread to mark read: the question itself, or a task's
   * thread (once the student has asked about the task).
   */
  questionId: number | null;
  /** task: a note or link can be sent for review now */
  canSubmit: boolean;
  /** true once the full conversation was loaded (not just the last message) */
  full: boolean;
  title: string;
  /** task: "Practice problem" · question: "Python L3 · Error handling" */
  subtitle: string;
  /** task: "Due Wed, 9 Dec" */
  due: string | null;
  status: ThreadStatus;
  unread: boolean;
  updated: string;
  /** opens Code Lab; the task completes when the solution is accepted */
  problemId: ID | null;
  /** linked program task (opens Programs) */
  programTaskId: ID | null;
  brief: string | null;
  messages: MentorMessage[];
};

export type ItemTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

/** A meeting with a mentor. */
export type MentorMeeting = {
  id: ID;
  /** "24 Dec 2026, 11:30 am" */
  when: string;
  /** "30 min with Farah Faculty · CL R2 GSoC" */
  detail: string;
  status: string;
  tone: ItemTone;
  /** set while the meeting can be joined: "Join" replaces the status */
  joinUrl: string | null;
};

export type MentorMilestone = {
  id: ID;
  title: string;
  /** "due 4 Dec 2026, 11:59 pm · Open Source Mentorship" */
  detail: string;
  status: string;
  tone: ItemTone;
};

/** Problems set by faculty; opens the assignment. */
export type FacultyAssignment = {
  id: ID;
  title: string;
  /** "3 of 3 problems solved · due 18 Dec 2026, 11:59 pm" */
  detail: string;
  done: boolean;
};

export type Mentor = {
  name: string;
  firstName: string;
  initials: string;
  replyNote: string;
};

export type GoalStage = {
  label: string;
  note: string;
  state: 'done' | 'current' | 'todo';
};

export type MentorOverview = {
  mentor: Mentor;
  goal: { percent: number; title: string; note: string; stages: GoalStage[] };
  checkIn: { when: string; note: string; link: string };
  lastNotes: { date: string; items: string[] };
  allNotes: { date: string; text: string }[];
  meetings: MentorMeeting[];
  milestones: MentorMilestone[];
  assignments: FacultyAssignment[];
  threads: MentorThread[];
};

/** What a new question is about (composer "About" select). */
export type AskContext = {
  key: string;
  title: string;
  subtitle: string;
  threadId: ID | null;
};
