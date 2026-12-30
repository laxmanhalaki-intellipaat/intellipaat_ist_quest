import type { ID } from '../../../types/common';

/** A contest or hackathon open for registration (prototype `CO`). */
export type Contest = {
  id: ID;
  kind: 'contest' | 'hackathon';
  title: string;
  /** "Solo · 2 hours · 6 problems" */
  format: string;
  /** "Sat, 12 Dec · 10:00 AM" */
  when: string;
  /** "Registration closes Fri" / "22 spots left" / "Full · waitlist open" */
  note: string;
  /** null = not open yet (no count shown) */
  capacity: { taken: number; total: number } | null;
  /** registration opens later: "Remind me" */
  opensLater: boolean;
  /** registration is over (closed, or the contest has started): no action */
  closed: boolean;
  /** registered before this session (server state) */
  registered: boolean;
};

/** The contest happening now, on the Contests tab. */
export type LiveContest = {
  id: ID;
  title: string;
  team: string;
  solved: number;
  total: number;
  secondsLeft: number;
};

export type HackStatusTone = 'success' | 'primary' | 'secondary' | 'neutral';

/** Hackathon card on the Hackathons tab (GET /quest/hackathons). */
export type HackathonSummary = {
  id: ID;
  slug: string;
  title: string;
  /** "By IST Quest team" or null */
  organiser: string | null;
  /** plain text, entities decoded */
  summary: string;
  /** "IST hackathon" / "External hackathon" */
  kindLabel: string;
  /** "Teams of 2 to 4" */
  teamSize: string;
  /** "Hybrid" */
  mode: string;
  /** "28 to 29 Dec" */
  dates: string;
  /** "Registration closes Sat, 26 Dec" or "" */
  deadline: string;
  status: { label: string; tone: HackStatusTone };
  /** "Registered" / "Waitlisted" …, null when not registered */
  myRegistration: string | null;
};

export type CompeteOverview = {
  live: LiveContest | null;
  contests: Contest[];
  hackathons: HackathonSummary[];
  results: MyResultRow[];
  /** team contests the student can still form a team for */
  teamContests: TeamContest[];
  /** names for a team's context: "contest:4" → "ICPC Practice Cup" */
  contextTitles: Record<string, string>;
};

export type TeamContest = {
  id: number;
  title: string;
  /** "Teams of 2 to 3" */
  teamSize: string;
};

/** A row in My results. */
export type MyResultRow = {
  contestId: ID;
  title: string;
  /** "28 Nov · Solo" */
  meta: string;
  /** "23rd of 540" */
  rank: string;
  final: boolean;
  /** "Results not final yet" / "Final · added to Passport" */
  status: string;
};

/** One contest problem in the room (A–E). */
export type RoomProblem = {
  letter: string;
  problemId: ID;
  title: string;
  state: 'solved' | 'tried' | 'new';
  /** "Solved at 38 min · 1 wrong try" */
  detail: string;
};

/** A team's cell for one problem in the full standings. */
export type StandingCell =
  | { kind: 'solved'; minute: number; wrongTries: number }
  | { kind: 'failed'; tries: number }
  | { kind: 'pending'; count: number }
  | { kind: 'none' };

export type StandingRow = {
  rank: number;
  team: string;
  solved: number;
  /** total penalty time in minutes */
  time: number;
  isYou: boolean;
  cells: StandingCell[];
};

export type ContestRoom = {
  id: ID;
  title: string;
  team: string;
  members: string[];
  secondsLeft: number;
  /** one-line rule under the title: "Solve as many problems as you can…" */
  ruleSummary: string;
  /** how ranking works (behind the info tip) */
  rule: string;
  problems: RoomProblem[];
  /** scoreboard updates hidden in the last hour */
  scoreboardPaused: boolean;
  standings: StandingRow[];
  /** "Frozen at 60 min left · results stay provisional until reviewed" */
  freezeNote: string;
};

export type ResultProblem = {
  title: string;
  topic: string;
  max: number;
  got: number;
};

export type TimelineStep = {
  title: string;
  detail: string;
  state: 'done' | 'now' | 'next';
};

export type ContestResult = {
  contestId: ID;
  /** "You placed 23rd of 540" */
  headline: string;
  /** "November Code Sprint · 28 November · solo" */
  subtitle: string;
  final: boolean;
  stats: { value: string; label: string }[];
  problems: ResultProblem[];
  /** "Graphs and dynamic programming cost you the most points." */
  weakNote: string | null;
  timeline: TimelineStep[];
  /** what an appeal can be about; empty = appeals closed */
  appealOptions: string[];
};

export type HackStage = {
  title: string;
  detail: string;
  state: 'done' | 'now' | 'next';
};

export type HackStatement = {
  id: number;
  code: string;
  title: string;
  body: string;
  track: string | null;
  openInnovation: boolean;
  resources: { title: string; url: string }[];
  /** "3 of 15 teams" / "No team limit" */
  capacityLabel: string;
  /** 0..1, null when there's no limit */
  fill: number | null;
  full: boolean;
  canChoose: boolean;
  /** "Version 2 · updated 14 Dec", null for the first version */
  versionNote: string | null;
  changeNote: string | null;
};

export type HackRound = {
  id: number;
  title: string;
  /** "Opens 11 Dec · Due 27 Dec, 12:00 AM IST" */
  detail: string;
  /** "Open" / "Coming up" / "Closed" */
  statusLabel: string;
  state: 'done' | 'now' | 'next';
  acceptingSubmissions: boolean;
  submitted: boolean;
};

/** A program a team can ask to be referred to (ReferralSheet; referrals are not wired yet). */
export type Referral = { key: string; title: string; description: string };

export type HackTeam = {
  id: number;
  name: string;
  locked: boolean;
  isCaptain: boolean;
  min: number;
  max: number;
  members: { id: number; name: string; captain: boolean }[];
  pendingInvites: { id: number; name: string }[];
};

/** What a team can be created for on the Teams tab (hackathon teams start in the hackathon). */
export type TeamPurpose = 'icpc' | 'contest' | 'general';

/** A team on the Teams tab (GET /quest/teams). */
export type MyTeam = HackTeam & {
  /** "contest:4" (a key of CompeteOverview.contextTitles), null without an id */
  contextKey: string | null;
  /** "Contest #4" / "ICPC" / "Hackathon" / "Practice" */
  contextLabel: string;
  /** still changing: invite, lock and leave are possible */
  forming: boolean;
  /** "Forming" / "Locked" */
  statusLabel: string;
};

/** An invitation to someone else's team. */
export type TeamInvite = {
  id: number;
  teamName: string;
  /** "ICPC · from Ishaan ICPC · expires 19 Dec" */
  detail: string;
};

export type MyTeams = { teams: MyTeam[]; invites: TeamInvite[] };

export type Hackathon = {
  id: ID;
  slug: string;
  title: string;
  /** "IST hackathon" */
  kindLabel: string;
  /** "Hybrid" */
  mode: string;
  /** "28 to 29 Dec · Teams of 2 to 4 · mentors and certificate are on" */
  intro: string;
  description: string;
  rules: string;
  organiser: string | null;
  status: { label: string; tone: HackStatusTone };
  /** label/value rows for the overview */
  facts: { label: string; value: string }[];
  tracks: { id: number; title: string; description: string }[];
  statements: HackStatement[];
  stages: HackStage[];
  rounds: HackRound[];
  awards: { title: string; detail: string }[];
  team: HackTeam | null;
  teamMin: number;
  teamMax: number;
  /** registration status ("registered" …) or null */
  registration: { status: string; statementId: number | null } | null;
  registered: boolean;
  canRegister: boolean;
  blockers: { code: string; message: string }[];
  /** the student still has to form a team */
  needsTeam: boolean;
  canWithdraw: boolean;
};
