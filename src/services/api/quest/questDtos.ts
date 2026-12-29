/**
 * Response shapes of the IST API ({API_URL} = …/wp-json/ist/v1): the
 * `ist-quest` student routes plus the ist-core routes the app uses (auth, /me,
 * notifications). Taken from the test server on 14 Dec 2026 (see
 * docs/QUEST-API-MOBILE.md and __samples__/). Features map these to their own
 * models in api/*.mappers.ts; screens never see a DTO.
 *
 * Dates are ISO 8601 UTC strings. `server_time` is the clock to count down from.
 */

export type IsoDate = string;
export type Difficulty = 'easy' | 'medium' | 'hard';

/** WordPress REST error body: `{ code, message, data: { status } }`. */
export type WpErrorDto = {
  code: string;
  message: string;
  data?: { status?: number; params?: Record<string, string> } | null;
};

export type PagedDto<T> = {
  items: T[];
  total: number;
  page: number;
  per_page: number;
};

// ─── ist-core: auth, me, notifications ──────────────────────────────────────

export type CoreUserDto = {
  id: number;
  display_name: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
  roles: string[];
};

/** POST /auth/login and POST /auth/refresh (the refresh token rotates). */
export type AuthTokensDto = {
  token_type: 'Bearer';
  access_token: string;
  /** seconds (1 hour) */
  expires_in: number;
  refresh_token: string;
  /** seconds (30 days) */
  refresh_expires_in: number;
  user: CoreUserDto;
};

export type LoginBodyDto = {
  login: string;
  password: string;
  device?: 'web' | 'android' | 'ios';
};

/** POST /auth/forgot-password: the same answer whether or not the account exists. */
export type ForgotPasswordDto = {
  ok: boolean;
  message: string;
  /** seconds the emailed code works (900) */
  expires_in: number;
  /** seconds before another code can be sent (60) */
  resend_after: number;
};

/** POST /auth/reset-password: answers like /auth/login. */
export type ResetPasswordBodyDto = {
  login: string;
  code: string;
  new_password: string;
  device?: 'web' | 'android' | 'ios';
};

/** POST /auth/change-password (Bearer): answers like /auth/login. */
export type ChangePasswordBodyDto = {
  current_password: string;
  new_password: string;
  device?: 'web' | 'android' | 'ios';
};

type Named = { id: number; name: string };

/** GET /me */
export type CoreMeDto = {
  user: CoreUserDto;
  status: string;
  student: {
    roll_number: string | null;
    programs: string[];
    college: Named | null;
    batch: { id: number; title: string } | null;
    semester: Named | null;
    class: Named | null;
    subjects: {
      id: number;
      title: string;
      class_id: number;
      course_id: number | null;
    }[];
  } | null;
  programs: string[];
  is_staff: boolean;
  roles: string[];
  capabilities: string[];
  apps: {
    key: string;
    title: string;
    summary: string;
    path: string;
    audience: string;
    status: string;
  }[];
  unread_notifications: number;
};

/** GET /notifications (paged, plus the unread count) */
export type NotificationDto = {
  id: number;
  category: string;
  title: string;
  body: string;
  /** web path, e.g. "/quest/mini-quests", "/programs", "/passport/achievements/2" */
  deep_link: string | null;
  source_module: string;
  created_at: IsoDate;
  read_at: IsoDate | null;
};
export type NotificationsDto = PagedDto<NotificationDto> & { unread: number };

// ─── Quest: access, me, home, streak ────────────────────────────────────────

/** GET /quest/access */
export type QuestAccessDto = {
  allowed: boolean;
  /** "qst_no_access" | "qst_not_student" when not allowed */
  reason: string | null;
  message: string | null;
  staff: boolean;
};

/** A student's request to the campus office for Quest access. */
export type QuestAccessRequestDto = {
  id: number;
  /** "pending" | "approved" | "declined" | "cancelled" */
  status: string;
  note: string | null;
  decision_note?: string | null;
  created_at: IsoDate;
  decided_at?: IsoDate | null;
};

/** GET /quest/access/request */
export type QuestAccessRequestStateDto = {
  request: QuestAccessRequestDto | null;
  access: { allowed: boolean; reason: string | null; message: string | null };
  can_request: boolean;
  /** after a decline: when the student may ask again */
  can_request_again_at: IsoDate | null;
  server_time: IsoDate;
};

/** POST /quest/access/request → 201 new, 200 while one is pending */
export type QuestAccessRequestSentDto = {
  request: QuestAccessRequestDto;
  replayed: boolean;
};

/** GET /quest/me */
export type QuestMeDto = {
  user_id: number;
  programs: string[];
  college: Named | null;
  profile: {
    display_alias: string | null;
    public_opt_out: boolean;
    provisioned_at: IsoDate | null;
  };
  is_icpc: boolean;
};

/** GET /quest/practice-summary; also `metrics` in /quest/home and /quest/icpc */
export type QuestMetricsDto = {
  unique_solved: number;
  attempted: number;
  submissions: number;
  first_attempt_solved: number;
  /** percent, e.g. 42.9 */
  first_attempt_accuracy: number;
  by_difficulty: Record<Difficulty, number>;
  active_days_30: number;
  last_activity_at: IsoDate | null;
};

export type StreakDayState = 'qualified' | 'missed' | 'today' | 'frozen';

/** GET /quest/streak; also `streak` in /quest/home */
export type QuestStreakDto = {
  current: number;
  longest: number;
  /** "2026-12-13": the last day that counted */
  last_period_key: string | null;
  /** "2026-12-14" in India time */
  today: string;
  qualified_today: boolean;
  /** the last ~35 days, oldest first */
  calendar: { date: string; state: StreakDayState | string }[];
};

/** GET /quest/home: the Today screen in one call */
export type QuestHomeDto = {
  metrics: QuestMetricsDto;
  streak: QuestStreakDto;
  assignments: QuestAssignmentDto[];
  mini_quests: QuestMiniQuestDto[];
  contests: QuestContestDto[];
  is_icpc: boolean;
  /** problems first solved this ISO week; null when staff set the goal to 0 */
  weekly_goal: QuestWeeklyGoalDto | null;
  server_time: IsoDate;
};

export type QuestWeeklyGoalDto = {
  done: number;
  target: number;
  /** "problems" */
  unit: string;
  /** "2026-W51" */
  week: string;
  week_starts_at: IsoDate;
  week_ends_at: IsoDate;
  /** "Solve 5 problems this week to reach your goal" */
  note: string;
};

// ─── Practice: runtimes, problems, drafts, runs, submissions ────────────────

/** "c" | "cpp" | "java" | "python" | "javascript" | "sql" */
export type RuntimeCode = string;

/** GET /quest/runtimes → { items } */
export type QuestRuntimeDto = {
  id: number;
  code: RuntimeCode;
  label: string;
  language: string;
  version: string | null;
  status: string;
};

export type ProblemStatus = 'solved' | 'attempted' | 'unsolved';

/** GET /quest/problems (paged) */
export type QuestProblemListItemDto = {
  id: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  problem_type: string;
  tags: string[];
  status: ProblemStatus;
  bookmarked: boolean;
  skill: { id: number; title: string } | null;
  level: number | null;
  /** from difficulty: easy 15, medium 30, hard 45 */
  est_minutes: number | null;
};

export type ProblemsQuery = {
  page?: number;
  per_page?: number;
  search?: string;
  difficulty?: Difficulty;
  status?: ProblemStatus;
  tag?: string;
  runtime?: RuntimeCode;
  bookmarked?: boolean;
};

export type ContextType =
  | 'practice'
  | 'assignment'
  | 'contest'
  | 'upsolve'
  | 'mini_quest';

/** Where a problem was opened from; sent on problem, draft, run and submit. */
export type QuestContext = { context_type: ContextType; context_id: number };

/** GET /quest/problems/{ref} */
export type QuestProblemDto = {
  id: number;
  slug: string;
  version_id: number;
  version_no: number;
  title: string;
  statement: string;
  input_format: string | null;
  output_format: string | null;
  constraints: string | null;
  difficulty: Difficulty;
  problem_type: string;
  tags: string[];
  time_limit_ms: number;
  memory_limit_kb: number;
  scoring_policy: string;
  max_score: number;
  samples: {
    ordinal: number;
    input: string;
    output: string;
    explanation: string | null;
  }[];
  /** the languages allowed here, each with its starter code */
  runtimes: {
    id: number;
    code: RuntimeCode;
    label: string;
    language: string;
    starter_code: string;
  }[];
  hints: {
    id: number;
    /** "hint" | "editorial" */
    kind: string;
    ordinal: number;
    /** "immediate" | "after_attempts" | "after_solve" … */
    release_rule: string;
    release_after_attempts: number | null;
    released: boolean;
    /** null while not released */
    body: string | null;
  }[];
  context: {
    type: ContextType;
    id: number | null;
    title: string | null;
    deadline: IsoDate | null;
    allow_custom_input: boolean;
    hints_enabled: boolean;
  };
  status: { solved: boolean; attempted: boolean; last_verdict: string | null };
  bookmarked: boolean;
  server_time: IsoDate;
};

/** GET /quest/drafts (the starter code when nothing is saved yet) */
export type QuestDraftDto = {
  code: string;
  revision: number;
  saved_at: IsoDate | null;
  is_starter: boolean;
};

export type SaveDraftBodyDto = {
  problem_id: number;
  runtime: RuntimeCode;
  code: string;
  /** the revision last received (0 for the first save) */
  revision: number;
} & Partial<QuestContext>;

export type RunBodyDto = {
  problem_id: number;
  runtime: RuntimeCode;
  code: string;
  custom_input?: string;
} & Partial<QuestContext>;

/** POST /quest/runs and /quest/submissions answer at once with status queued */
export type QueuedDto = { id: number; status: 'queued' };

export type RunStatus = 'queued' | 'running' | 'done' | 'error';

/**
 * GET /quest/runs/{id}. NOTE: no finished run could be captured (the test
 * judge never picked one up), so the `cases` fields are a best guess and are
 * read defensively by the code-lab mapper.
 */
export type QuestRunDto = {
  id: number;
  status: RunStatus | string;
  verdict: string | null;
  /** "samples" | "custom" */
  input_kind: string;
  compile_output: string | null;
  cases: QuestRunCaseDto[];
  created_at: IsoDate;
  finished_at: IsoDate | null;
};
export type QuestRunCaseDto = {
  ordinal?: number;
  verdict?: string | null;
  input?: string | null;
  expected?: string | null;
  expected_output?: string | null;
  output?: string | null;
  actual_output?: string | null;
  stdout?: string | null;
  stderr?: string | null;
  time_ms?: number | null;
  memory_kb?: number | null;
  passed?: boolean | null;
};

export type SubmitBodyDto = {
  problem_id: number;
  runtime: RuntimeCode;
  code: string;
  /** 8–80 chars, new for each submit; reused only to retry the same submit */
  idempotency_key: string;
} & Partial<QuestContext>;

export type SubmissionStatus =
  | 'queued'
  | 'running'
  | 'judged'
  | 'error'
  | 'cancelled';

/** GET /quest/submissions (paged) and /quest/submissions/{id} (with code) */
export type QuestSubmissionDto = {
  id: number;
  problem_id: number;
  problem_slug: string;
  title: string;
  version_id: number;
  version_no: number;
  runtime: RuntimeCode;
  context_type: ContextType;
  context_id: number | null;
  team_id: number | null;
  attempt_no: number;
  status: SubmissionStatus | string;
  /** "accepted" | "wrong_answer" | "time_limit" | "memory_limit" | "runtime_error" | "compile_error" | "output_limit" | "partial" */
  verdict: string | null;
  score: number | null;
  max_score: number | null;
  tests_passed: number | null;
  tests_total: number | null;
  time_ms: number | null;
  memory_kb: number | null;
  compile_output: string | null;
  is_late: boolean;
  submitted_at: IsoDate;
  judged_at: IsoDate | null;
  code?: string;
  /** true when a retried submit returned the earlier submission */
  replayed?: boolean;
};

export type SubmissionsQuery = Partial<QuestContext> & {
  problem_id?: number;
  verdict?: string;
  page?: number;
  per_page?: number;
};

// ─── Assignments, mini quests ───────────────────────────────────────────────

/** GET /quest/assignments → { items }, /quest/assignments/{id} */
export type QuestAssignmentDto = {
  id: number;
  title: string;
  instructions: string | null;
  set_id: number;
  college_id: number | null;
  starts_at: IsoDate;
  due_at: IsoDate;
  late_policy: string;
  status: string;
  revision: number;
  problems: {
    problem_id: number;
    version_id: number;
    slug: string;
    title: string;
    difficulty: Difficulty;
    required: boolean;
    points: number | null;
    solved_here: boolean;
    attempted: boolean;
  }[];
  progress: {
    /** "not_started" | "in_progress" | "completed" */
    status: string;
    solved: number;
    total: number;
    score: number;
    /** newer servers; older ones only have `status` */
    done?: boolean;
    extended_due_at: IsoDate | null;
    completed_at: IsoDate | null;
  };
};

/** GET /quest/mini-quests → { items, server_time }, /quest/mini-quests/{id} */
export type QuestMiniQuestDto = {
  /** occurrence id */
  id: number;
  schedule_id: number;
  title: string;
  description: string | null;
  is_mandatory: boolean;
  /** "2026-12-14" (daily) */
  occurrence_key: string;
  opens_at: IsoDate;
  closes_at: IsoDate;
  window: 'upcoming' | 'open' | 'closed' | string;
  state: 'not_started' | 'in_progress' | 'completed' | 'expired' | string;
  completion: { type: string; min?: number };
  items_done: number;
  items_total: number;
  completed_at: IsoDate | null;
  /** XP the published reward rules pay on completion; null when none */
  xp?: number | null;
  /** detail only */
  problems?: {
    problem_id: number;
    slug: string;
    title: string;
    difficulty: Difficulty;
    solved: boolean;
  }[];
};

// ─── Contests, teams, ICPC ──────────────────────────────────────────────────

export type ContestPhase =
  | 'draft'
  | 'scheduled'
  | 'registration_open'
  | 'registration_closed'
  | 'running'
  | 'frozen'
  | 'ended'
  | 'final'
  | 'cancelled';

/** GET /quest/contests → { items, server_time }, /quest/contests/{id} */
export type QuestContestDto = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  rules_text: string | null;
  /** "weekly" | "practice" | "icpc" … */
  contest_kind: string;
  participation: 'individual' | 'team';
  team_min: number;
  team_max: number;
  /** "icpc" | "ioi" … */
  scoring: string;
  penalty_minutes: number;
  tie_rule: string;
  counted_verdicts: string[];
  registration_opens_at: IsoDate | null;
  registration_closes_at: IsoDate | null;
  starts_at: IsoDate;
  ends_at: IsoDate;
  freeze_at: IsoDate | null;
  capacity: number | null;
  allow_waitlist: boolean;
  allowed_runtimes: RuntimeCode[] | null;
  upsolve_enabled: boolean;
  status: string;
  phase: ContestPhase | string;
  college_id: number | null;
  registered_count: number;
  revision: number;
  server_time: IsoDate;
  registration: QuestRegistrationDto | null;
  can_register: boolean;
  /** detail and home only; empty until it starts */
  problems?: {
    label: string;
    problem_id: number;
    version_id: number;
    slug: string;
    title: string;
    difficulty: Difficulty;
    points: number | null;
    mine: { solved: boolean; attempts: number; minute: number | null } | null;
  }[];
};

export type QuestRegistrationDto = {
  /** "registered" | "waitlisted" | "withdrawn" */
  status: string;
  participant_key: string;
  team_id: number | null;
  ends_at: IsoDate | null;
  registered_at: IsoDate;
};

/** GET /quest/contests/{id}/scoreboard (409 qst_not_started before it starts) */
export type QuestScoreboardDto = {
  state: string;
  frozen: boolean;
  phase: string;
  labels: string[];
  rows: {
    rank: number;
    participant_key: string;
    name: string;
    team_id: number | null;
    user_id: number | null;
    solved: number;
    penalty: number;
    score: number;
    problems: {
      label: string;
      solved: boolean;
      attempts: number;
      minute: number | null;
      pending: number;
      points: number;
    }[];
  }[];
  server_time: IsoDate;
};

/** GET /quest/contests/{id}/analysis */
export type QuestContestAnalysisDto = {
  contest_id: number;
  phase: string;
  participant_key: string;
  result: {
    rank: number | null;
    solved: number;
    penalty: number;
    score: number;
    state: string;
  } | null;
  problems: {
    label: string;
    problem_id: number;
    title: string;
    difficulty: Difficulty;
    history: {
      submission_id: number;
      verdict: string | null;
      status: string;
      minute: number;
    }[];
  }[];
  upsolve: {
    problem_id: number;
    title?: string;
    label?: string;
    solved?: boolean;
  }[];
};

/** GET /quest/teams → { teams, invites } */
export type QuestTeamDto = {
  id: number;
  name: string;
  context_type: 'contest' | 'icpc' | 'hackathon' | 'general';
  context_id: number | null;
  captain_id?: number;
  college_id?: number;
  min_size?: number;
  max_size?: number;
  /** "forming" | "locked" … */
  status?: string;
  revision?: number;
  members?: {
    user_id: number;
    name: string;
    role?: string;
    status?: string;
    joined_at?: IsoDate;
  }[];
  pending_invites?: {
    id: number;
    user_id: number;
    name: string;
    expires_at: IsoDate;
  }[];
  is_captain?: boolean;
};
export type QuestTeamInviteDto = {
  id: number;
  team_id: number;
  team_name?: string;
  context_type?: string;
  invited_by?: string;
  expires_at?: IsoDate;
  status?: string;
};

/** A cohort in GET /quest/icpc (the same ids as /quest/programs) */
export type QuestIcpcCohortDto = {
  id: number;
  title: string;
  description?: string | null;
  season?: string | null;
  college_id?: number;
  applications_open_at?: IsoDate | null;
  applications_close_at?: IsoDate | null;
  starts_at?: IsoDate | null;
  ends_at?: IsoDate | null;
  capacity?: number | null;
  /** "applications_open" | "screening" | "active" … */
  status: string;
  revision?: number;
  /** questions in order; answers are keyed by index */
  questions: string[];
  stages: QuestProgramStageDto[];
  application: {
    id?: number;
    status: string;
    submitted_at?: IsoDate | null;
  } | null;
  can_apply: boolean;
  mentor: { id: number; name: string } | null;
};

export type QuestProgramStageDto = {
  id: number;
  ordinal: number;
  title: string;
  /** "contest" | "task" | "interview" … */
  stage_type: string;
  source_ref?: string | null;
  /** "draft" | "open" | "results_published" | "closed" … */
  status: string;
};

/** GET /quest/icpc */
export type QuestIcpcDto = {
  is_icpc_student: boolean;
  metrics: QuestMetricsDto;
  cohorts: QuestIcpcCohortDto[];
  teams: QuestTeamDto[];
  contests: {
    id: number;
    title: string;
    participation: 'individual' | 'team';
    starts_at: IsoDate;
    phase: string;
    rank: number | null;
    solved: number | null;
    penalty: number | null;
    final: boolean;
  }[];
  upsolve: {
    id: number;
    contest_id: number;
    contest_title: string;
    /** problem letter in the contest, e.g. "B" */
    label: string;
    problem_id: number;
    /** "assigned" | "solved" … */
    status: string;
    due_at: IsoDate | null;
  }[];
  official_competitions: {
    id: number;
    title: string;
    season: string;
    stage: string;
    official_url: string | null;
    registration_deadline: IsoDate | null;
    event_starts_at: IsoDate | null;
    event_ends_at: IsoDate | null;
    status: string;
  }[];
};

// ─── Mastery, assessments, programs, hackathons, mentor ─────────────────────

/** GET /quest/mastery → { skills, server_time } */
export type QuestSkillDto = {
  id: number;
  key: string;
  title: string;
  description: string | null;
  /** "SEQUENTIAL" | "HYBRID" … */
  model: string;
  /** "target" (set by faculty) | "self" … */
  source: string;
  current_level: number;
  /** from the latest diagnostic ("Find my level"); null if none */
  suggested_level?: number | null;
  target_level: number | null;
  target_due_at: IsoDate | null;
  exempt: boolean;
  /** "met" | "on_track" | "at_risk" | "missed" */
  target_state: string | null;
  next_level_pct: number;
  levels: {
    level_no: number;
    label: string;
    verified: boolean;
    verified_at: IsoDate | null;
  }[];
  /** the next level to work on; null at the top level */
  focus: {
    level_no: number;
    label: string;
    outcomes: string | null;
    pct: number;
    topics: {
      id: number;
      title: string;
      problems: number;
      solved: number;
      links: { title?: string; url: string }[];
      /** an unsolved problem for "Practise this topic", or null */
      practice_problem_id?: number | null;
      /** up to 5 */
      problem_ids?: number[];
    }[];
    steps: {
      id: number;
      /** "problem_count" | "manual" | "viva" | "project" | "practical" … */
      type: string;
      title: string;
      mandatory: boolean;
      met: boolean;
      value: number | null;
      need: number | null;
      max_attempts: number | null;
    }[];
  } | null;
};

/** GET /quest/assessments → { items, server_time } */
export type QuestAssessmentDto = {
  id: number;
  title: string;
  category: string | null;
  /** "practice" | "graded" … */
  purpose: string;
  opens_at: IsoDate;
  closes_at: IsoDate;
  window: 'upcoming' | 'open' | 'closed' | string;
  duration_minutes: number;
  sections: number;
  questions: number;
  max_attempts: number;
  attempts_used: number;
  in_progress: boolean;
  done: boolean;
  result: QuestAttemptResultDto | null;
};

/** A released (or pending) result, in the list and in the submit answer. */
export type QuestAttemptResultDto = {
  attempt_id?: number;
  state: string;
  submitted_at: IsoDate | null;
  released: boolean;
  /** "pass" | "fail" | "pending" … */
  result_state: string | null;
  score: number | null;
  max_score: number | null;
  /** percent */
  pass_mark?: number | null;
  by_topic?: { topic: string; score: number; max: number }[];
  faculty_note?: string | null;
};

/**
 * mcq_single: "b"; mcq_multi: ["a","c"]; numeric: number or string;
 * short_text / descriptive: text; null, "" or [] clears.
 */
export type AttemptAnswerDto = string | number | string[] | null;

export type QuestAttemptQuestionDto = {
  id: number;
  /** "mcq_single" | "mcq_multi" | "numeric" | "short_text" | "descriptive" | coding types … */
  type: string;
  text: string;
  options?: { key: string; text: string }[];
  marks: number;
  negative_marks: number;
  /** diagnostic papers only */
  skill_id?: number;
  level?: number;
};

/**
 * POST /quest/assessments/{id}/attempts (201 new, 200 + resumed) and
 * GET /quest/assessments/attempts/{attempt_id}. No answer keys.
 */
export type QuestAttemptPaperDto = {
  attempt_id: number;
  attempt_no: number;
  instance_id: number;
  title: string;
  instructions: string | null;
  /** "in_progress" | "submitted" | "evaluated" … */
  state: string;
  started_at: IsoDate;
  ends_at: IsoDate;
  submitted_at: IsoDate | null;
  server_time: IsoDate;
  duration_minutes: number;
  /** "free" | "linear" */
  navigation: string;
  integrity: Record<string, unknown>;
  total_marks: number;
  sections: {
    id: number;
    title: string;
    questions: QuestAttemptQuestionDto[];
  }[];
  /** question id → saved answer */
  answers?: Record<string, AttemptAnswerDto>;
  resumed?: boolean;
  result?: QuestAttemptResultDto | null;
};

/** PUT /quest/assessments/attempts/{attempt_id}/answers */
export type QuestSaveAnswersDto = {
  attempt_id: number;
  saved: number;
  /** question id → its revision count ({ "21": 1 }) */
  revisions: Record<string, number>;
  saved_at: IsoDate;
  ends_at: IsoDate;
  server_time: IsoDate;
};

/** POST /quest/assessments/attempts/{attempt_id}/submit */
export type QuestSubmitAttemptDto = {
  attempt_id: number;
  state: string;
  submitted_at: IsoDate;
  released: boolean;
  result: QuestAttemptResultDto | null;
  /** diagnostic papers only: suggested starting level per skill */
  diagnostic?: {
    released: boolean;
    partial: boolean;
    suggestions: QuestDiagnosticSuggestionDto[];
  };
  server_time: IsoDate;
};

/** GET /quest/programs → { items, server_time } */
export type QuestProgramDto = {
  id: number;
  /** "icpc" | "gsoc" | "hackathon" */
  program: string;
  title: string;
  season: string | null;
  summary: string | null;
  applications_open_at: IsoDate | null;
  applications_close_at: IsoDate | null;
  starts_at: IsoDate | null;
  ends_at: IsoDate | null;
  capacity: number | null;
  seats_left: number | null;
  participation: 'individual' | 'team';
  status: string;
  application: { status: string; submitted_at: IsoDate | null } | null;
  mentor: { id: number; name: string } | null;
  milestones: { total: number; done: number } | null;
};

/** GET /quest/hackathons → { items, server_time } */
export type QuestHackathonDto = {
  id: number;
  slug: string;
  title: string;
  /** "internal" | "external" */
  origin: string;
  /** "online" | "offline" | "hybrid" */
  mode: string;
  organiser: string | null;
  external_url: string | null;
  /** may contain HTML entities (&hellip;) */
  summary: string | null;
  registration_opens_at: IsoDate | null;
  registration_closes_at: IsoDate | null;
  starts_at: IsoDate | null;
  ends_at: IsoDate | null;
  team_min: number;
  team_max: number;
  /** "registration_open" | "running" | "judging" | "completed" … */
  status: string;
  registration: QuestHackathonRegistrationDto | null;
};

export type QuestHackathonRegistrationDto = {
  id?: number;
  status: string;
  team_id?: number | null;
  statement_id?: number | null;
  registered_at?: IsoDate | null;
  [key: string]: unknown;
};

/** GET /quest/hackathons/{id or slug} */
export type QuestHackathonDetailDto = QuestHackathonDto & {
  description: string | null;
  rules_text: string | null;
  cross_campus_teams: boolean;
  mentor_enabled: boolean;
  certificate_enabled: boolean;
  leaderboard_enabled: boolean;
  tracks: {
    id: number;
    title: string;
    description: string | null;
    ordinal: number;
  }[];
  statements: {
    id: number;
    code: string;
    title: string;
    body: string;
    resources: { title: string; url: string }[];
    track: { id: number; title: string } | null;
    is_open_innovation: boolean;
    status: string;
    version_no: number;
    change_note: string | null;
    updated_at: IsoDate;
    team_capacity: number | null;
    teams_taken: number;
    can_choose: boolean;
    versions: {
      version_no: number;
      title: string;
      body: string;
      [k: string]: unknown;
    }[];
  }[];
  rounds: {
    id: number;
    ordinal: number;
    title: string;
    opens_at: IsoDate | null;
    deadline_at: IsoDate | null;
    /** "draft" | "open" | "closed" … */
    status: string;
    accepting_submissions: boolean;
    submission_schema: {
      repo_url: boolean;
      demo_url: boolean;
      video_url: boolean;
      fields: { key: string; label: string; max?: number }[];
    };
    my_submission: Record<string, unknown> | null;
    my_result: Record<string, unknown> | null;
  }[];
  my_team: QuestTeamDto | null;
  awards: { title?: string; rank?: number | null; [k: string]: unknown }[];
  can_register: boolean;
  register_blockers: { code: string; message: string }[];
  can_withdraw: boolean;
  server_time: IsoDate;
};

/** GET /quest/programs/{id} */
export type QuestProgramDetailDto = Omit<
  QuestProgramDto,
  'milestones' | 'application' | 'mentor'
> & {
  description: string | null;
  /** questions in order; answers are keyed by index ("0", "1", …) */
  questions: string[];
  stages: QuestProgramStageDto[];
  can_apply: boolean;
  teams: unknown;
  application: {
    id: number;
    status: string;
    submitted_at: IsoDate | null;
    answers: Record<string, string>;
    team: unknown;
  } | null;
  is_mentee: boolean;
  mentor: { id: number; name: string; since?: IsoDate } | null;
  milestones: {
    id: number;
    title: string;
    description: string | null;
    ordinal: number;
    due_at: IsoDate | null;
    /** "planned" | "in_progress" | "submitted" | "approved" … */
    status: string;
    /** "mine" | "cohort" */
    scope: string;
  }[];
  can_report: boolean;
  report_weeks: {
    week: string;
    week_starts_on: string;
    week_ends_on: string;
    due_at: IsoDate;
    report_id: number | null;
    status: string | null;
  }[];
  weekly_reports: QuestWeeklyReportDto[];
  reviews: QuestMentorReviewDto[];
  can_add_pull_request: boolean;
  pull_requests: QuestPullRequestDto[];
  server_time: IsoDate;
};

export type QuestWeeklyReportDto = {
  id: number;
  week: string;
  week_starts_on: string;
  week_ends_on: string;
  due_at: IsoDate;
  done: string;
  next: string;
  blockers: string | null;
  hours: number | null;
  /** "submitted" | "late" | "reviewed" */
  status: string;
  submitted_at: IsoDate | null;
  updated_at: IsoDate | null;
  revision: number;
  can_edit: boolean;
};

export type QuestMentorReviewDto = {
  id: number;
  cohort_id: number;
  target_type: string;
  target_id: number;
  rating: number | null;
  comments: string;
  mentor: { id: number; name: string };
  /** "shared" | "resolved" */
  status: string;
  created_at: IsoDate;
  updated_at: IsoDate;
  /** "none" | "acknowledged" | "responded" | "disputed" */
  mentee_response: string;
  mentee_response_text: string | null;
  mentee_responded_at: IsoDate | null;
  can_respond: boolean;
};

export type QuestPullRequestDto = {
  id: number;
  repo: string;
  number: number;
  title: string;
  url: string;
  /** "open" | "merged" | "closed" */
  state: string;
  is_draft: boolean;
  additions: number | null;
  deletions: number | null;
  opened_at: IsoDate | null;
  merged_at: IsoDate | null;
  closed_at: IsoDate | null;
  /** "api" | "manual" */
  source: string;
  /** "auto" | "pending" | "verified" | "rejected" */
  verification: string;
  tracked_repo: boolean;
  created_at: IsoDate;
};

/** GET /quest/icpc/cohorts/{id}/interview (slots were empty on the test server: slot shape guessed) */
export type QuestInterviewDto = {
  cohort: { id: number; title: string; status: string };
  stage: {
    id: number;
    ordinal: number;
    title: string;
    status: string;
    opens_at: IsoDate | null;
    closes_at: IsoDate | null;
  } | null;
  slots: QuestInterviewSlotDto[];
  my_booking:
    | (QuestInterviewSlotDto & {
        slot_id?: number;
        status?: string;
        meeting_url?: string | null;
        location?: string | null;
      })
    | null;
  can_book: boolean;
  blockers: { code: string; message: string }[];
  change_cutoff_hours: number;
  server_time: IsoDate;
};

export type QuestInterviewSlotDto = {
  id: number;
  starts_at: IsoDate;
  ends_at?: IsoDate | null;
  mode?: string | null;
  seats_left?: number | null;
  interviewer?: { id: number; name: string } | string | null;
  [key: string]: unknown;
};

/** GET /quest/mentor */
export type QuestMentorDto = {
  mentor: {
    id: number;
    name: string;
    program: string;
    cohort: string;
    since: IsoDate;
  } | null;
  tasks: {
    id: number;
    title: string;
    description: string | null;
    /** "pull_request" | "document" | "general" */
    type: string;
    program: string;
    due_at: IsoDate | null;
    /** "assigned" | "in_progress" | "submitted" | "changes_requested" | "approved" | "blocked" */
    status: string;
    blocked_reason: string | null;
    review: {
      state: string;
      comment: string | null;
      reviewed_at: IsoDate | null;
      submitted_at: IsoDate | null;
    } | null;
  }[];
  questions: QuestMentorQuestionDto[];
  /** problems set by faculty */
  assignments: QuestAssignmentDto[];
  /** newest first; missing on older servers */
  meetings?: QuestMentorMeetingDto[];
  /** across the student's programs; missing on older servers */
  milestones?: QuestMentorMilestoneDto[];
  server_time: IsoDate;
};

export type QuestMentorMeetingDto = {
  id: number;
  starts_at: IsoDate;
  duration_minutes: number;
  /** the mentor's name */
  mentor: string;
  cohort: string | null;
  /** "scheduled" | "rescheduled" | "completed" | "missed" | "cancelled" */
  status: string;
  upcoming: boolean;
  /** set while the student can join */
  meeting_url: string | null;
};

export type QuestMentorMilestoneDto = {
  id: number;
  title: string;
  due_at: IsoDate | null;
  cohort: string | null;
  /** "planned" | "in_progress" | "submitted" | "approved" | "missed" */
  status: string;
  overdue: boolean;
};

export type QuestMentorMessageDto = {
  id?: number;
  body: string;
  at: IsoDate;
  mine: boolean;
  author: string;
};

/** A question in GET /quest/mentor (`messages` is a count there). */
export type QuestMentorQuestionDto = {
  id: number;
  subject: string;
  /** "task" | "milestone" | "general" … */
  context: string;
  /** the task or milestone id */
  context_id?: number | null;
  /** "open" | "resolved" | "closed" */
  status: string;
  /** "mentor" | "mentee" | "none" */
  awaiting: string;
  reply_due_at: IsoDate | null;
  messages: number;
  last: QuestMentorMessageDto | null;
  unread: boolean;
};

/** GET /quest/mentor/questions/{id}, and every question write. */
export type QuestMentorThreadDto = Omit<QuestMentorQuestionDto, 'messages'> & {
  /** oldest first */
  messages: QuestMentorMessageDto[];
  message_count: number;
  server_time?: IsoDate;
};

export type QuestMentorTaskDto = QuestMentorDto['tasks'][number];

/** GET /quest/mentor/tasks/{id}, and the task submit / reply. */
export type QuestMentorTaskDetailDto = QuestMentorTaskDto & {
  milestone_id: number | null;
  can_submit: boolean;
  /** newest first */
  submissions: {
    version_no: number;
    body: string | null;
    links: string[];
    review_state: string | null;
    review_comment: string | null;
    reviewed_at: IsoDate | null;
    created_at: IsoDate;
  }[];
  /** the task's question thread, once there is one */
  thread_id: number | null;
  thread_status: string | null;
  unread: boolean;
  messages: QuestMentorMessageDto[];
  server_time?: IsoDate;
};

export type ItemsDto<T> = { items: T[]; server_time?: IsoDate };

// ── Rewards (ist-core /rewards/*): XP, badges, leaderboards, prizes ─────────

export type RewardTxKind = 'award' | 'manual' | 'reversal' | 'adjustment';

export type RewardTxDto = {
  id: number;
  amount: number;
  requested_amount: number;
  /** "partial" = a daily limit cut it to `amount` of `requested_amount` */
  cap_decision: 'none' | 'full' | 'partial' | string;
  kind: RewardTxKind | string;
  rule: { id: number; key: string; label: string; version_no?: number } | null;
  source_module: string;
  source_type?: string;
  source_id?: string;
  reversal_of: number | null;
  reversed_by: number | null;
  note: string | null;
  occurred_at: IsoDate;
  posted_at?: IsoDate;
};

export type RewardBadgeTier =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'special'
  | string;

export type RewardEarnedBadgeDto = {
  id: number;
  badge_id: number;
  badge_key: string;
  title: string;
  description: string;
  image_url: string | null;
  tier: RewardBadgeTier;
  status: 'active' | 'revoked' | string;
  awarded_at: IsoDate;
  revoked_at: IsoDate | null;
  revoked_reason: string | null;
};

export type RewardCatalogueBadgeDto = {
  badge_id: number;
  badge_key: string;
  title: string;
  description: string;
  image_url: string | null;
  tier: RewardBadgeTier;
  recurrence: string;
  auto_award: boolean;
  earned_count: number;
  last_earned_at: IsoDate | null;
  progress: { current: number; target: number; label: string } | null;
};

export type RewardBadgesDto = {
  earned: RewardEarnedBadgeDto[];
  catalogue: RewardCatalogueBadgeDto[];
};

export type RewardPrivacyDto = {
  leaderboard_opt_out: boolean;
  /** the approved alias others see */
  alias: string | null;
  alias_status: 'none' | 'pending' | 'approved' | 'rejected' | string;
  pending_alias: string | null;
  alias_reject_reason: string | null;
  alias_requested_at?: IsoDate | null;
  alias_reviewed_at?: IsoDate | null;
};

export type RewardBoardRowDto = {
  rank: number;
  value: number;
  name: string;
  anonymous: boolean;
  is_me: boolean;
  reached_at?: IsoDate;
  user_id?: number;
  alias?: string | null;
};

export type RewardBoardDto = {
  id: number;
  key: string;
  title: string;
  description: string;
  metric: 'xp' | 'event_count' | 'badges' | string;
  period: 'all_time' | 'week' | 'month' | string;
  current_period_key?: string;
};

export type RewardMeDto = {
  balance: {
    total_xp: number;
    credited_xp: number;
    debited_xp: number;
    tx_count: number;
    this_week_xp: number;
    this_month_xp: number;
    updated_at: IsoDate | null;
  };
  recent: RewardTxDto[];
  badges_count: number;
  latest_badges: RewardEarnedBadgeDto[];
  leaderboards: {
    id: number;
    title: string;
    period: string;
    period_key: string;
    status: 'provisional' | 'final' | string;
    me: RewardBoardRowDto | null;
    ranked_total: number;
  }[];
  privacy: RewardPrivacyDto;
  note?: string;
};

export type RewardLeaderboardDto = {
  board: RewardBoardDto & { tie_rule?: string; version_no?: number };
  period_key: string;
  period_bounds: [IsoDate | null, IsoDate | null];
  status: 'provisional' | 'final' | string;
  last_updated: IsoDate | null;
  total: number;
  ranked_total: number;
  page: number;
  per_page: number;
  items: RewardBoardRowDto[];
  me: RewardBoardRowDto | null;
};

/** GET /rewards/grants: prizes approved for the student (paid outside the app) */
export type RewardGrantDto = {
  id: number;
  title: string;
  source_module: string;
  reward_type: string;
  my_share: number | null;
  currency: string | null;
  status:
    | 'recommended'
    | 'approved'
    | 'fulfilled'
    | 'paid'
    | 'rejected'
    | 'cancelled'
    | string;
  updated_at: IsoDate;
};

// ── Passport (ist-core /passport/me) ────────────────────────────────────────

export type PassportAchievementDto = {
  id: number;
  category: { id: number; code: string; name: string; group: string };
  achievement_type: string;
  source_system: string;
  source_label: string;
  title: string;
  issuer: string | null;
  start_date: string | null;
  end_date: string | null;
  student_role: string | null;
  outcome_type: string | null;
  status:
    | 'draft'
    | 'submitted'
    | 'in_review'
    | 'changes_requested'
    | 'verified'
    | 'rejected'
    | 'revoked'
    | string;
  submitted_at: IsoDate | null;
  verified_at: IsoDate | null;
  created_at: IsoDate;
  updated_at: IsoDate;
};

export type PassportMeDto = {
  provisioned: boolean;
  profile: {
    official: {
      name: string;
      roll_number: string | null;
      programs: { key: string; label: string }[];
      college: { id: number; name: string } | null;
      batch: string | null;
      semester: { id: number; name: string } | null;
      class: { id: number; name: string } | null;
      enrollment_status: string;
    };
    headline: string | null;
    public_enabled: boolean;
    last_synced_at: IsoDate | null;
    updated_at: IsoDate | null;
  } | null;
  completeness: number;
  counts: { verified: number; in_review: number; [k: string]: unknown };
  recent: PassportAchievementDto[];
  pending: PassportAchievementDto[];
  skills: {
    verified: {
      skill_key: string;
      name: string;
      group: string;
      level: number;
      level_label: string | null;
      assessed_at: IsoDate | null;
    }[];
    self_reported_count: number;
    verified_count: number;
  };
  portfolio: { public_enabled: boolean; active_links: number };
  export_enabled: boolean;
  last_synced_at: IsoDate | null;
};

/** GET /passport/me/portfolio: the public page settings */
export type PassportPortfolioDto = {
  public_enabled: boolean;
  slug: string | null;
  public_url: string | null;
  published_at: IsoDate | null;
  sections: string[];
  /** sent back as expected_version when saving */
  version?: number;
  available_sections?: string[];
};

// ── Passport writes (ist-core, same bodies as the web app's passport client) ──

/** PATCH /passport/me/profile */
export type PassportProfileBodyDto = {
  headline: string;
  bio: string;
  interests: string[];
  links: {
    github: string;
    linkedin: string;
    website: string;
    portfolio: string[];
  };
  expected_version: number;
};

/** PUT /passport/me/skills { skills } */
export type PassportSelfSkillDto = { name: string; level_label: string };

/** PUT /passport/me/portfolio */
export type PassportPortfolioBodyDto = {
  public_enabled: boolean;
  slug: string;
  sections: string[];
  expected_version?: number;
};

/** POST /passport/me/achievements (with category) and PATCH …/{id} (with expected_version) */
export type PassportClaimBodyDto = {
  category?: string;
  title: string;
  issuer: string;
  start_date: string | null;
  end_date: string | null;
  student_role: string;
  description: string;
  contribution: string;
  outcome_type: string;
  links?: string[];
  expected_version?: number;
};

/** POST /passport/me/achievements/{id}/evidence */
export type PassportEvidenceBodyDto =
  | { kind: 'url'; url: string }
  | { kind: 'file'; file_name: string; data_base64: string };

/** GET /quest/appeals: one of my appeals (contest, assessment, integrity, …) */
export type QuestAppealDto = {
  id: number;
  object_type: 'contest' | 'assessment' | string;
  object_id: number;
  /** "Contest: November Warm-up" */
  subject: string;
  about: string;
  text: string;
  status: 'open' | 'in_review' | 'accepted' | 'rejected' | 'withdrawn' | string;
  decision_note: string | null;
  decided_at: IsoDate | null;
  created_at: IsoDate;
  can_withdraw: boolean;
};

export type QuestAppealsDto = {
  items: QuestAppealDto[];
  about_options: { key: string; label: string }[];
  server_time?: IsoDate;
};

// ─── Diagnostic ("Find my level") ───────────────────────────────────────────

export type QuestDiagnosticDto = {
  instance_id: number;
  assessment_id: number;
  title: string;
  instructions: string | null;
  opens_at: IsoDate;
  closes_at: IsoDate;
  window: 'upcoming' | 'open' | 'closed' | string;
  duration_minutes: number;
  questions: number;
  max_attempts: number;
  attempts_used: number;
  access_code_required: boolean;
  skills: { id: number; name: string; levels: number[] }[];
  /** my attempt, when started */
  attempt: {
    id: number;
    attempt_no?: number;
    /** "in_progress" | "submitted" | "evaluated" */
    state: string;
    started_at: IsoDate;
    ends_at?: IsoDate;
    submitted_at: IsoDate | null;
  } | null;
  /** "no_attempts_left" … */
  can_start: boolean;
  blocked_reason: string | null;
};

/** One skill's suggestion (submit response `diagnostic.suggestions[]`, GET `results[]`). */
export type QuestDiagnosticSuggestionDto = {
  skill_id: number;
  /** "Python" */
  skill: string;
  suggested_level: number;
  /** "Beginner" */
  level_label: string | null;
  score: number;
  /** "high" | "medium" | "low" */
  confidence: string;
  /** not every level had questions */
  partial: boolean;
  levels: { level: number; score: number; max: number; passed: boolean }[];
  taken_at: IsoDate;
  attempt_id: number;
};

/** GET /quest/diagnostic */
export type QuestDiagnosticStateDto = {
  diagnostic: QuestDiagnosticDto | null;
  results: QuestDiagnosticSuggestionDto[];
  server_time: IsoDate;
};

// ── Passport profile (ist-core /passport/me/*) ─────────────────────────────

/** GET /passport/me/profile */
export type PassportProfileDto = {
  official: {
    name: string;
    roll_number: string | null;
    programs: { key: string; label: string }[];
    college: { id: number; name: string } | null;
    batch: string | null;
    semester: { id: number; name: string } | null;
    class: { id: number; name: string } | null;
    enrollment_status: string;
  };
  headline: string | null;
  bio: string | null;
  photo_url: string | null;
  links: {
    github: string;
    linkedin: string;
    website: string;
    portfolio: { title?: string; url: string }[] | string[];
  };
  interests: string[];
  lifecycle_status: string;
  public_enabled: boolean;
  version: number;
  last_synced_at: IsoDate | null;
  updated_at: IsoDate | null;
  completeness: number;
};

export type PassportSkillDto = {
  skill_key: string;
  name: string;
  group: string | null;
  framework_version: string;
  level: number;
  level_label: string | null;
  self_reported: boolean;
  evidence_achievement_id: number | null;
  assessed_at: IsoDate | null;
};

/** GET /passport/me/skills */
export type PassportSkillsDto = {
  verified: PassportSkillDto[];
  self_reported: PassportSkillDto[];
};

/** GET /passport/categories → { items } */
export type PassportCategoryDto = {
  id: number;
  code: string;
  name: string;
  group: string;
  section: string;
  manual_allowed: boolean;
  secondary_review: boolean;
  secondary_review_mode: string;
  default_visibility: string;
};

export type PassportEvidenceDto = {
  id: number;
  /** "source_event" | "file" | "link" */
  kind: string;
  label: string | null;
  url: string | null;
  file_name: string | null;
  mime: string | null;
  size_bytes: number | null;
  scan_status: string;
  created_at: IsoDate;
};

/** GET /passport/me/achievements/{id} */
export type PassportAchievementDetailDto = PassportAchievementDto & {
  student_id: number;
  self_reported: boolean;
  revision: number;
  version: number;
  visibility: string;
  semester_id: number | null;
  revoked_at: IsoDate | null;
  description: string | null;
  contribution: string | null;
  team_ref: unknown;
  details: Record<string, unknown>;
  money: unknown;
  evidence: PassportEvidenceDto[];
  history: {
    revision: number;
    change_source: string;
    created_at: IsoDate;
    snapshot: Record<string, unknown>;
  }[];
  reviews: {
    decision?: string;
    note?: string | null;
    created_at?: IsoDate;
    [k: string]: unknown;
  }[];
  corrections: unknown[];
  featured: unknown;
  can_edit: boolean;
  can_submit: boolean;
  can_request_correction: boolean;
  can_nominate: boolean;
};

/** GET /passport/evidence/{id}: the file itself, base64 */
export type PassportEvidenceFileDto = {
  data_base64: string;
  mime: string;
  file_name: string;
};

/** GET /me/github */
export type GithubStatusDto = {
  configured: boolean;
  account: {
    login: string;
    url?: string;
    connected_at?: IsoDate;
    [k: string]: unknown;
  } | null;
  callback_url?: string;
};

// ── Learning paths (ist-legacy /lp/*; camelCase) ─────────────────────────────

export type LpLockStateDto = {
  status: 'available' | 'locked' | string;
  message?: string;
  lockReason?: { message: string };
};

export type LpBadgeProgressDto = {
  name: string;
  color: string;
  /** "points" | "streak" … */
  type: string;
  threshold: number;
  current?: number;
  pct?: number;
  remaining?: number;
};

/** GET /lp/dashboard */
export type LpDashboardDto = {
  learner: { id: number; displayName: string; avatarUrl: string | null };
  gamification: {
    totalXp: number;
    weeklyXp: number;
    semesterXp: number;
    level: {
      number: number;
      title: string;
      currentXp: number;
      requiredXp: number;
      progressPercent: number;
    };
    streak: { current: number; best: number; lastActiveDate: string | null };
  };
  comebackOffer: { xp?: number; message?: string; [k: string]: unknown } | null;
  earnedBonus: { total: number; items: unknown[] };
  badges: { earned: LpBadgeProgressDto[]; next: LpBadgeProgressDto[] };
  nextExercise: {
    id: number;
    title: string;
    baseXp: number;
    estimatedMinutes: number;
  } | null;
  semesterRank: {
    rank: number;
    semesterXp: number;
    totalStudents: number;
    topPercent: number;
  } | null;
  exercisesDone: {
    completed: number;
    total: number;
    subjectName: string;
  } | null;
  currentSubject: {
    id: number;
    pathId: number;
    name: string;
    description: string;
    completionPct: number;
    completed: number;
    total: number;
    difficulties: {
      key: string;
      name: string;
      total: number;
      completed: number;
    }[];
  } | null;
  comingUpNext: { name: string; description: string; lockMsg: string }[];
  weeklyLeague: {
    name: string;
    entries: {
      rank: number;
      name: string;
      score: number;
      isCurrentUser: boolean;
    }[];
    myRank: number | null;
  } | null;
  personalBests: unknown;
};

/** GET /lp/paths */
export type LpPathsDto = {
  paths: {
    id: number;
    name: string;
    description: string;
    semester: { id: number; name: string } | null;
    subjectCount: number;
    completedSubjects: number;
    completionPercent: number;
    isAssigned: boolean;
    hasProgress: boolean;
  }[];
};

/** GET /lp/journey?path_id= */
export type LpJourneyDto = {
  path: {
    id: number;
    name: string;
    description: string;
    semester: { id: number; name: string } | null;
  };
  mainFlow: LpSubjectSummaryDto[];
  branches: LpSubjectSummaryDto[];
};

export type LpSubjectSummaryDto = {
  id: number;
  name: string;
  description: string;
  prerequisiteIds: number[];
  lockState: LpLockStateDto;
  completedCount: number;
  totalCount: number;
  completionPercent: number;
};

/** "video" | "text" | "pdf" | "mcq" | "code" … */
export type LpExerciseKind = string;

export type LpExerciseSummaryDto = {
  id: number;
  title: string;
  exerciseType: LpExerciseKind;
  baseXp: number;
  earnedXp: number;
  evalMode: string;
  submitted: boolean;
  /** "not_started" | "passed" | "locked" … */
  submissionState: string;
  estimatedMinutes: number;
  /** "not_started" | "completed" | "skipped" … */
  status: string;
  bestStars: number;
  lockState: LpLockStateDto;
  kind: LpExerciseKind;
};

/** GET /lp/journey/{subjectId}?path_id= */
export type LpSubjectDto = {
  subject: { id: number; name: string };
  difficultyLevels: {
    key: string;
    name: string;
    completedCount: number;
    totalCount: number;
    completionPercent: number;
    lockState: LpLockStateDto;
    exercises: LpExerciseSummaryDto[];
  }[];
  openAll: boolean;
  skipsLeft: number;
  pathId: number;
};

/** GET /lp/exercise/{id}?path_id= */
export type LpExerciseDto = {
  id: number;
  title: string;
  type: LpExerciseKind;
  kind: LpExerciseKind;
  baseXp: number;
  completed: boolean;
  videoEmbed: string | null;
  /** HTML (paragraphs, links, iframes) */
  contentHtml: string;
  pathId: number;
  subject: { id: number; name: string };
  level: { key: string; name: string };
  status: string;
  submissionState: string;
  earnedXp: number;
  estimatedMinutes: number;
  pdfUrl: string | null;
  labId: number | null;
  quizId: number | null;
  skip: {
    allowed: boolean;
    limit: number;
    used: number;
    remaining: number;
    already: boolean;
  };
};

/** POST /lp/exercise/{id}/complete (shape not captured: no write was made) */
export type LpCompleteDto = {
  success?: boolean;
  xpEarned?: number;
  [k: string]: unknown;
};

/** GET /lp/mcq/{exerciseId} */
export type LpQuizDto = {
  quiz: { id: number; title: string; description: string | null };
  showAnswers: boolean;
  questions: {
    id: number;
    question: string;
    options: string[];
    multiple: boolean;
    /** only after a submission */
    selected?: number[];
    correct?: number[];
    isCorrect?: boolean;
  }[];
  submission: {
    correct: number;
    total: number;
    percent: number;
    xp: number;
    submittedAt: string;
  } | null;
};

/** POST /lp/mcq/{exerciseId} { answers: { [questionId]: number[] }, path_id } (shape not captured) */
export type LpQuizResultDto = LpQuizDto & { [k: string]: unknown };

/** GET /lp/xp-ledger */
export type LpLedgerDto = {
  total: number;
  entries: {
    amount: number;
    type: string;
    label: string;
    detail: string | null;
    /** "YYYY-MM-DD HH:mm:ss", India time */
    date: string;
  }[];
};

/** GET /lp/leaderboard/overall, /lp/leaderboard/weekly?week_offset= */
export type LpLeaderboardDto = {
  period: {
    type: 'semester' | 'weekly' | string;
    name: string;
    rangeLabel?: string;
    weekOffset?: number;
    isCurrentWeek?: boolean;
    isPast?: boolean;
    canGoBack?: boolean;
    canGoForward?: boolean;
    startsAt: string | null;
    endsAt: string | null;
    status: string;
    daysRemaining: number;
    isNewWeek: boolean;
    lastWeek: { rank: number; score: number } | null;
  };
  currentLearner: {
    rank: number | null;
    hasXp: boolean;
    score: number;
    totalStudents: number;
    rankedStudents: number;
    batchRankLabel: string;
    topPercent: number;
    nextRank: number | null;
    xpToNextRank: number;
    topScore: number;
    xpToFirst: number;
    isFirst: boolean;
    leadOverNext: number;
  };
  entries: {
    rank: number;
    userId?: number;
    displayName: string;
    className: string | null;
    score: number;
    isCurrentUser: boolean;
    topPercent: number;
    badges: LpBadgeProgressDto[];
  }[];
  unranked: {
    displayName: string;
    className?: string | null;
    isCurrentUser?: boolean;
  }[];
  unrankedTotal: number;
  unrankedLimit: number;
};
