import type { ID } from '../../../types/common';

export type ProgressStats = {
  streakDays: number;
  problemsSolved: number;
  xp: number;
  badgesEarned: number;
  badgesTotal: number;
};

/** A verified result shown on the Overview timeline (also in the Passport). */
/** `date` is the web's line: "Intellipaat · verified 19 Nov 2026" */
export type Achievement = { id: ID; title: string; date: string };

/** A skill's verified level; level 0 = not verified yet. */
export type SkillLevel = {
  id: ID;
  /** "Python" */
  name: string;
  /** "Python Programming" */
  fullName: string;
  level: number;
  /** the server's name of that level ("Practitioner"); the prototype name when absent */
  levelLabel?: string;
  /** date the level was verified, "14 Oct" */
  verifiedOn: string | null;
};

export type WeakTopic = {
  name: string;
  skill: string;
  /** percent */ score: number;
};

export type ProgressOverview = {
  stats: ProgressStats;
  /** 140 days (20 weeks × 7), oldest first; 0 / 30 / 60 / 100 = how much was solved */
  activity: number[];
  /** Newest verified Passport items (web: up to 5) */
  achievements: Achievement[];
  /** false when /passport/me/achievements failed (Passport not switched on) */
  passportOn: boolean;
  skills: SkillLevel[];
  weakTopics: WeakTopic[];
  /** Passport tab summary (short wording; the full record is on the Passport screen) */
  passport: { contributions: PassportRow[]; contests: PassportRow[] };
};

export type BadgeIcon =
  | 'code'
  | 'star'
  | 'flame'
  | 'bug'
  | 'users'
  | 'git'
  | 'database'
  | 'target'
  | 'trophy'
  | 'layers'
  | 'award';
export type BadgeTone =
  | 'secondary'
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning';

export type Badge = {
  id: ID;
  name: string;
  icon: BadgeIcon;
  tone: BadgeTone;
  earned: boolean;
  /** what it is for; earned ones add the date ("Earned 13 Dec") */
  description: string;
  /** locked: 0–100 */
  progress: number;
  /** locked with a counter: "0 of 1" */
  progressLabel?: string;
};

/** A leaderboard the student can open (GET /rewards/leaderboards). */
export type BoardInfo = { id: ID; title: string; description: string };

export type LeaderboardRow = {
  rank: number;
  name: string;
  initials: string;
  /** the board's value: XP (or a count on non-XP boards) */
  xp: number;
  isMe: boolean;
  /** the student chose to hide their name */
  anonymous: boolean;
};

export type Leaderboard = {
  boardId: ID;
  title: string;
  description: string;
  /** column header: "XP", "XP this week" */
  valueLabel: string;
  /** "Provisional" until the period is final */
  final: boolean;
  rows: LeaderboardRow[];
  /** the student's own row when it is not in `rows` (ranked lower, or hidden) */
  me: LeaderboardRow | null;
  /** "Updated 10 minutes ago" */
  updated: string;
};

/** Leaderboard privacy (GET/PUT /rewards/me/privacy). */
export type BoardPrivacy = {
  /** hidden from other students ("Anonymous student"); still sees own rank */
  optOut: boolean;
  /** the approved alias others see, or null (they see the name) */
  alias: string | null;
  aliasStatus: 'none' | 'pending' | 'approved' | 'rejected';
  /** the alias waiting for staff, or the one they turned down */
  pendingAlias: string | null;
  rejectReason: string | null;
};

export type XpKind = 'award' | 'manual' | 'reversal' | 'adjustment';

export type XpEntry = {
  id: ID;
  /** "13 Dec 2026, 10:00 am" (India time) */
  date: string;
  /** what paid it: "Daily Mini Quest completed (v1)" */
  title: string;
  /** a note that differs from the rule, or "Capped: 5 of 10 XP." */
  detail?: string;
  kind: XpKind;
  /** "Award", "Manual award", "Reversal", "Correction" */
  kindLabel: string;
  /** a later reversal cancelled it */
  reversed: boolean;
  amount: number;
};

export type RewardStatus =
  | 'recommended'
  | 'approved'
  | 'fulfilled'
  | 'paid'
  | 'rejected'
  | 'cancelled';

/** A prize approved for the student (GET /rewards/grants). */
export type Reward = {
  id: ID;
  title: string;
  /** "Build & Earn · certificate · INR 5,000" */
  prize: string;
  status: RewardStatus;
  icon: 'trophy' | 'award';
};

export type XpHistory = {
  summary: { total: number; week: number; month: number; badges: number };
  /** "XP measures engagement only…" */
  note: string | null;
  rewards: Reward[];
  entries: XpEntry[];
  /** more history than the first page */
  totalEntries: number;
};

export type AppealStatus =
  | 'waiting'
  | 'review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export type Appeal = {
  id: ID;
  /** "Contest: November Warm-up · Score" */
  title: string;
  /** "Sent 24 Nov" or "Sent 24 Nov · decided 25 Nov" */
  sent: string;
  status: AppealStatus;
  statusLabel: string;
  /** staff's reason, once decided */
  decisionNote: string | null;
};

export type PassportRow = {
  id: ID;
  title: string;
  detail: string;
  /** "24 Nov" or "Pending" */
  date: string;
  pending: boolean;
  /** the Passport achievement behind the row (opens its detail screen) */
  achievementId?: ID;
};

export type Passport = {
  name: string;
  initials: string;
  programme: string;
  passportId: string;
  updated: string;
  /** the public page, or null while the student keeps the passport private */
  shareUrl: string | null;
  skills: SkillLevel[];
  contributions: PassportRow[];
  contests: PassportRow[];
  /** GET /passport/me/profile; null when it couldn't load */
  profile: PassportProfile | null;
  /** GET /passport/me/skills (falls back to the verified skills of /passport/me) */
  skillChips: PassportSkillChips;
  /** the values the edit forms start from */
  edit: PassportEditState;
};

/** A labelled fact: "Roll number" · "P001". */
export type Fact = { label: string; value: string };

export type PassportLink = {
  key: string;
  /** "GitHub", "LinkedIn", "Website", "Portfolio" */
  label: string;
  url: string;
};

/** The student's profile on the Passport. */
export type PassportProfile = {
  name: string;
  initials: string;
  photoUrl: string | null;
  headline: string | null;
  bio: string | null;
  /** roll number, college, batch, semester, class, programs */
  official: Fact[];
  links: PassportLink[];
  interests: string[];
  /** 0–100 */
  completeness: number;
};

export type PassportSkillChip = {
  id: ID;
  name: string;
  /** verified: "level 2"; self-reported: the student's own label ("Beginner") */
  level: string;
  /** the achievement that proves the level (verified only) */
  achievementId: ID | null;
};

export type PassportSkillChips = {
  verified: PassportSkillChip[];
  selfReported: PassportSkillChip[];
};

export type AchievementStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'changes_requested'
  | 'verified'
  | 'rejected'
  | 'revoked';

export type EvidenceKind = 'record' | 'file' | 'link';

export type Evidence = {
  id: ID;
  kind: EvidenceKind;
  /** "Recorded by IST Quest", "Certificate", "certificate.pdf" */
  label: string;
  /** link evidence */
  url: string | null;
  mime: string | null;
  /** "47 KB" */
  size: string | null;
};

/** GET /passport/me/achievements/{id} → the Achievement screen. */
export type AchievementDetail = {
  id: ID;
  title: string;
  category: string;
  status: AchievementStatus;
  /** "Verified", "In review", … */
  statusLabel: string;
  /** "IST Quest", "Student submission" */
  source: string;
  issuer: string | null;
  /** "22 Nov – 23 Nov 2026", "From 5 Oct 2026", "2 Dec 2026" */
  dates: string | null;
  /** "2 Dec 2026" */
  verifiedOn: string | null;
  submittedOn: string | null;
  description: string | null;
  contribution: string | null;
  role: string | null;
  /** "Finalist", "Completed" */
  outcome: string | null;
  /** key facts from `details` (skill, level, framework, …) */
  facts: Fact[];
  evidence: Evidence[];
  reviews: { id: ID; decision: string; note: string | null; date: string | null }[];
  history: { revision: number; source: string; date: string }[];
  /** draft or sent back: details and evidence can change */
  canEdit: boolean;
  /** a draft (or changes requested) that can be sent to IST */
  canSubmit: boolean;
  /** verified: ask IST to correct it */
  canRequestCorrection: boolean;
  /** sent back as expected_version on edit / submit */
  version: number;
  /** the values the edit form starts from */
  form: AchievementForm;
};

/** The fields a student fills in for a Passport achievement (web: claim form). */
export type AchievementForm = {
  /** category code; only on new ones */
  category: string;
  title: string;
  issuer: string;
  /** YYYY-MM-DD or "" */
  startDate: string;
  endDate: string;
  role: string;
  /** participation, winner, … or "" */
  outcome: string;
  description: string;
  contribution: string;
  /** a proof link (new ones only; later links are added as evidence) */
  link: string;
};

/** A category a student can add an achievement in. */
export type AchievementCategory = { code: string; name: string };

/** The editable Passport profile (PATCH /passport/me/profile). */
export type PassportProfileForm = {
  headline: string;
  bio: string;
  github: string;
  linkedin: string;
  website: string;
  /** comma separated in the form */
  interests: string;
  /** self-reported skills, comma separated (PUT /passport/me/skills) */
  skills: string;
};

/** What the edit forms need beyond what the Passport shows. */
export type PassportEditState = {
  /** null when /passport/me/profile couldn't load (editing is off) */
  profile: (PassportProfileForm & { version: number; portfolio: string[] }) | null;
  /** self-reported skills with the student's own level labels */
  selfSkills: { name: string; levelLabel: string }[];
  /** null when /passport/me/portfolio couldn't load */
  portfolio: {
    publicEnabled: boolean;
    slug: string;
    sections: string[];
    version: number | undefined;
  } | null;
};
