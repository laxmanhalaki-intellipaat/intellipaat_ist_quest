import type { ID } from '../../../types/common';

export type User = {
  id: ID;
  name: string;
  email: string;
  initials: string;
  /** profile photo (Gravatar fallback from the server), or null */
  avatarUrl?: string | null;
};

/**
 * Whether Quest is open for this student (decided by their IST class):
 * active · ineligible = class doesn't have Quest yet · suspended = campus paused access.
 */
export type QuestAccess = 'active' | 'ineligible' | 'suspended';

/** Where a first SSO visit lands: "Find my level first" or "Jump straight in". */
export type StartChoice = 'diagnostic' | 'today';

/** Shown on the SSO steps ("Active in B.Tech CSE · Semester 3 · …"). */
export type AccessSummary = {
  status: QuestAccess;
  /** the server's reason when access is not active ("Your class is not in the Quest pilot yet.") */
  message: string | null;
  /** "CSE-A · Year 1 · Test Campus Pune" (class · semester · college) */
  classLabel: string | null;
  /** number of skills the academic team set as goals */
  goalCount: number;
};

/** The "Ask my campus office" request (GET /quest/access/request). */
export type AccessRequestInfo = {
  /** none: never asked · pending: waiting · declined · approved */
  status: 'none' | 'pending' | 'declined' | 'approved';
  /** "Sent 15 Dec" */
  sentLabel: string | null;
  /** the office's reason after a decline */
  decisionNote: string | null;
  /** the button is shown only when the server allows a new request */
  canRequest: boolean;
  /** "18 Dec 2026": when a declined student may ask again */
  askAgainOn: string | null;
};
