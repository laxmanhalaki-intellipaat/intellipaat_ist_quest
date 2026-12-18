import type { ID } from '../../../types/common';

export type ProgramTone = 'or' | 'pu' | 'gr' | 'rd' | 'am';
export type ProgramIcon = 'git' | 'trophy' | 'target' | 'layers' | 'code';
export type Audience = 'student' | 'professional';
/** Explore filter chips: All · College students · Working professionals · Evenings and weekends */
export type AudienceFilter = 'all' | 'student' | 'professional' | 'flexible';

/** enrolled: in the program · screening: selection running · null: open to apply */
export type ProgramStatus = 'enrolled' | 'screening' | null;

/** Tag colours: the prototype tones, or the grey default */
export type StatusTone = ProgramTone | 'default';

/** Applications: open now, opening later, or over. */
export type ApplyState = 'open' | 'later' | 'closed';

export type Program = {
  id: ID;
  /** "gsoc" | "icpc" | "hackathon": picks the My program view */
  kind?: string;
  /** the program id on the server (/quest/programs/{id}) */
  sourceId?: number;
  title: string;
  subtitle: string;
  icon: ProgramIcon;
  tone: ProgramTone;
  audience: Audience[];
  length: string;
  hours: string;
  schedule: string;
  start: string;
  /** "48 seats left", or null */
  seats: string | null;
  outcome: string;
  prerequisite: string;
  status: ProgramStatus;
  /** applications open / later / closed (Apply only when open) */
  applyState: ApplyState;
  /** the server's application status ("Submitted", "Shortlisted"), when applied */
  applicationLabel: string | null;
  /** enrolled only */
  week: number | null;
  weeks: number | null;
};

export type Faq = { question: string; answer: string };

export type ProgramsOverview = {
  programs: Program[];
  faqs: Faq[];
  /** "1 of 5 milestones done" on the Continue banner */
  continueNote: string;
};

export type StageState = 'done' | 'current' | 'todo';
export type Stage = { label: string; note: string; state: StageState };

// ─── Program detail (GET /quest/programs/{id}) ──────────────────────────────

export type Milestone = {
  id: ID;
  title: string;
  description: string;
  /** "Mine" | "Cohort" */
  scope: string;
  statusLabel: string;
  tone: StatusTone;
  /** "Due Fri, 18 Dec" */
  due: string;
};

export type ReportWeek = {
  week: string;
  /** "14 to 20 Dec" */
  label: string;
  /** "Due Mon, 21 Dec" */
  due: string;
  statusLabel: string | null;
  reportId: ID | null;
};

export type WeeklyReport = {
  id: ID;
  week: string;
  /** "7 to 13 Dec" */
  label: string;
  done: string;
  next: string;
  blockers: string;
  hours: number | null;
  status: string;
  statusLabel: string;
  tone: StatusTone;
  /** "Sent Sun, 13 Dec" */
  sent: string;
  canEdit: boolean;
};

export type ReviewResponse = 'acknowledged' | 'responded' | 'disputed';

export type MentorReview = {
  id: ID;
  mentor: string;
  /** 1 to 5, or null */
  rating: number | null;
  comments: string;
  /** "Milestone review · 13 Dec" */
  title: string;
  canRespond: boolean;
  /** null until the student responds */
  response: { label: string; text: string; date: string } | null;
};

export type PullRequest = {
  id: ID;
  title: string;
  /** "ist-demo/events-core#231" */
  ref: string;
  url: string;
  stateLabel: string;
  tone: StatusTone;
  /** "Pending check" / "Rejected", or null when checked */
  verification: string | null;
  /** "+6 −1", or "" */
  diff: string;
};

export type ProgramDetail = {
  id: ID;
  /** "gsoc" | "icpc" | "hackathon" */
  kind: string;
  title: string;
  /** "GSoC preparation" */
  typeLabel: string;
  season: string;
  /** "23 Nov 2026 to 15 Feb 2027" */
  dates: string;
  /** "Apply by Sun, 27 Dec" / "Applications closed 10 Dec" */
  applyNote: string;
  seats: string | null;
  statusLabel: string;
  tone: StatusTone;
  description: string;
  stages: Stage[];
  /** the interview stage is open: GET /quest/icpc/cohorts/{id}/interview */
  interviewOpen: boolean;
  questions: string[];
  applyState: ApplyState;
  canApply: boolean;
  application: {
    statusLabel: string;
    tone: StatusTone;
    submitted: string;
    answers: { question: string; answer: string }[];
  } | null;
  isMentee: boolean;
  mentor: { name: string; initials: string; since: string } | null;
  milestones: Milestone[];
  canReport: boolean;
  reportWeeks: ReportWeek[];
  reports: WeeklyReport[];
  reviews: MentorReview[];
  canAddPullRequest: boolean;
  pullRequests: PullRequest[];
};

export type GithubStatus = {
  configured: boolean;
  /** "@login", or null when not connected */
  account: string | null;
  accountUrl: string | null;
};

export type InterviewSlot = {
  id: number;
  /** "Thu, 24 Dec · 4:30 PM" */
  time: string;
  mode: string;
  /** "2 places left", or "" */
  seats: string;
  full: boolean;
};

export type Interview = {
  title: string;
  /** "Book by Fri, 25 Dec" */
  window: string;
  blockers: string[];
  canBook: boolean;
  /** booking and changes close this many hours before the slot */
  cutoffHours: number;
  slots: InterviewSlot[];
  booking: {
    slotId: number | null;
    time: string;
    mode: string;
    meetingUrl: string | null;
    location: string | null;
    /** false within cutoffHours of the slot */
    canChange: boolean;
  } | null;
};

// ─── ICPC page (GET /quest/icpc) ────────────────────────────────────────────

export type IcpcCohort = {
  id: ID;
  title: string;
  statusLabel: string;
  tone: StatusTone;
  season: string;
  /** "Applications close Wed, 23 Dec", or "" */
  closes: string;
  mentor: string | null;
  /** "Qualifier contest → Coach interview" */
  stages: string;
  /** the student has an application in this cohort */
  applied: boolean;
  applyState: ApplyState;
  canApply: boolean;
};

export type IcpcOverview = {
  isIcpcStudent: boolean;
  stats: { value: string; label: string }[];
  cohorts: IcpcCohort[];
  teams: { id: ID; name: string; line: string }[];
  contests: { id: ID; title: string; line: string; final: boolean }[];
  upsolve: {
    id: ID;
    title: string;
    statusLabel: string;
    tone: StatusTone;
    due: string;
    problemId: ID;
  }[];
  official: {
    id: ID;
    title: string;
    line: string;
    deadline: string;
    url: string | null;
  }[];
};

// ─── GSoC "My program" (programs + program detail + mentor tasks) ──────────

export type WeekItemAction = 'report' | 'thread';
export type WeekItem = {
  id: ID;
  title: string;
  subtitle: string;
  actionLabel: string;
  action: WeekItemAction;
  /** thread → the task it opens */
  taskId: ID | null;
};

export type TaskCard = { id: ID; title: string; note: string };
export type TaskColumn = { title: string; tasks: TaskCard[] };

export type GsocDashboard = {
  /** /quest/programs id of the cohort */
  programId: ID;
  cohort: string;
  cohortTag: string;
  week: number;
  weeks: number;
  statusLabel: string;
  progressNote: string;
  stats: { value: string; label: string }[];
  thisWeek: WeekItem[];
  mentor: { name: string; initials: string; replyNote: string };
  taskColumns: TaskColumn[];
  /** milestones, reviews, PRs from GET /quest/programs/{id} */
  detail: ProgramDetail;
};

export type TaskMessage = {
  id: ID;
  mine: boolean;
  name: string;
  initials: string;
  role: string | null;
  time: string;
  text: string;
};

export type ProgramTask = {
  id: ID;
  title: string;
  subtitle: string;
  statusLabel: string;
  details: { label: string; value: string }[];
  history: { label: string; date: string; state: StageState }[];
  messages: TaskMessage[];
};
