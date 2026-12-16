import { apiClient } from '../client';
import { handleResponse } from '../handleResponse';
import type {
  AuthTokensDto,
  ChangePasswordBodyDto,
  CoreMeDto,
  ItemsDto,
  ForgotPasswordDto,
  LoginBodyDto,
  NotificationsDto,
  PagedDto,
  PassportAchievementDto,
  ProblemsQuery,
  QuestAccessRequestSentDto,
  QuestAccessRequestStateDto,
  QuestDiagnosticStateDto,
  QuestAccessDto,
  QuestAssessmentDto,
  AttemptAnswerDto,
  QuestAssignmentDto,
  QuestAttemptPaperDto,
  QuestContestAnalysisDto,
  QuestContestDto,
  QuestContext,
  QuestDraftDto,
  QuestHackathonDto,
  QuestHomeDto,
  QuestIcpcDto,
  QuestMeDto,
  QuestMentorDto,
  QuestMentorTaskDetailDto,
  QuestMentorThreadDto,
  QuestMetricsDto,
  QuestMiniQuestDto,
  QuestProblemDto,
  QuestProblemListItemDto,
  QuestProgramDto,
  QuestRegistrationDto,
  QuestRunDto,
  QuestRuntimeDto,
  QuestSaveAnswersDto,
  QuestScoreboardDto,
  QuestSkillDto,
  QuestStreakDto,
  QuestSubmissionDto,
  QuestSubmitAttemptDto,
  PassportMeDto,
  QuestAppealDto,
  QuestAppealsDto,
  PassportPortfolioDto,
  RewardBadgesDto,
  RewardBoardDto,
  RewardGrantDto,
  RewardLeaderboardDto,
  RewardMeDto,
  RewardPrivacyDto,
  RewardTxDto,
  QuestTeamDto,
  QuestTeamInviteDto,
  QueuedDto,
  RunBodyDto,
  SaveDraftBodyDto,
  SubmissionsQuery,
  SubmitBodyDto,
  GithubStatusDto,
  LpCompleteDto,
  LpDashboardDto,
  LpExerciseDto,
  LpJourneyDto,
  LpLeaderboardDto,
  LpLedgerDto,
  LpPathsDto,
  LpQuizDto,
  LpQuizResultDto,
  LpSubjectDto,
  PassportAchievementDetailDto,
  PassportCategoryDto,
  PassportClaimBodyDto,
  PassportEvidenceBodyDto,
  PassportEvidenceFileDto,
  PassportPortfolioBodyDto,
  PassportProfileBodyDto,
  PassportProfileDto,
  PassportSelfSkillDto,
  PassportSkillsDto,
  QuestHackathonDetailDto,
  QuestHackathonRegistrationDto,
  QuestInterviewDto,
  QuestMentorReviewDto,
  QuestProgramDetailDto,
  QuestPullRequestDto,
  QuestWeeklyReportDto,
  ResetPasswordBodyDto,
} from './questDtos';

/**
 * Every student route of the IST API (docs/QUEST-API-MOBILE.md), on {API_URL}
 * = …/wp-json/ist/v1. The Bearer token and the refresh-on-401 come from the
 * apiClient interceptors. Each call returns the DTO or throws an ApiError
 * whose `code` is the server's error code (qst_…, istc_…).
 *
 * Mirrors questApi() of the web client (packages/api/src/modules/quest.ts).
 */

const get = async <T>(path: string, params?: object) =>
  handleResponse(await apiClient.get<T>(path, params));
const post = async <T>(path: string, body?: object) =>
  handleResponse(await apiClient.post<T>(path, body ?? {}));
const put = async <T>(path: string, body: object) =>
  handleResponse(await apiClient.put<T>(path, body));
const del = async <T>(path: string) =>
  handleResponse(await apiClient.delete<T>(path));
const patch = async <T>(path: string, body: object) =>
  handleResponse(await apiClient.patch<T>(path, body));

/** Drops undefined values and turns booleans into 1 / 0 for query strings. */
function query(params?: object): Record<string, string | number> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    out[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
  });
  return out;
}

const id = (v: number | string) => encodeURIComponent(String(v));
/** `?path_id=` for the learning-path routes, when a path is chosen */
const pathQuery = (pathId?: number | null) =>
  pathId ? { path_id: pathId } : undefined;

export const coreApi = {
  /** POST /auth/login (no Bearer token) */
  login: (body: LoginBodyDto) => post<AuthTokensDto>('/auth/login', body),
  /** POST /auth/logout { refresh_token } */
  logout: (refreshToken: string) =>
    post<{ ok: boolean }>('/auth/logout', { refresh_token: refreshToken }),
  /** POST /auth/forgot-password { login }: emails a 6-digit code (15 min). */
  forgotPassword: (login: string) =>
    post<ForgotPasswordDto>('/auth/forgot-password', { login }),
  /** POST /auth/reset-password: signs in with the new password; other sessions end. */
  resetPassword: (body: ResetPasswordBodyDto) =>
    post<AuthTokensDto>('/auth/reset-password', body),
  /** POST /auth/change-password: new tokens for this device; other sessions end. */
  changePassword: (body: ChangePasswordBodyDto) =>
    post<AuthTokensDto>('/auth/change-password', body),
  /** GET /me: user, student record (college, batch, class), unread count */
  me: () => get<CoreMeDto>('/me'),
  notifications: (q?: { page?: number; per_page?: number }) =>
    get<NotificationsDto>('/notifications', query(q)),
  markNotificationRead: (nid: number | string) =>
    post<unknown>(`/notifications/${id(nid)}/read`),
  markAllNotificationsRead: () => post<unknown>('/notifications/read-all'),

  // Rewards: XP, badges, leaderboards, prizes (same routes the web uses)
  /** GET /rewards/me: XP balance, latest XP and badges, my ranks, privacy */
  rewards: () => get<RewardMeDto>('/rewards/me'),
  xpHistory: (q?: { page?: number; per_page?: number }) =>
    get<PagedDto<RewardTxDto>>('/rewards/me/transactions', query(q)),
  badges: () => get<RewardBadgesDto>('/rewards/me/badges'),
  privacy: () => get<RewardPrivacyDto>('/rewards/me/privacy'),
  /** alias is sent only when it changed; a new alias waits for staff approval */
  setPrivacy: (body: { leaderboard_opt_out: boolean; alias?: string }) =>
    put<RewardPrivacyDto>('/rewards/me/privacy', body),
  leaderboards: () => get<ItemsDto<RewardBoardDto>>('/rewards/leaderboards'),
  leaderboard: (
    boardId: number | string,
    q?: { page?: number; per_page?: number },
  ) =>
    get<RewardLeaderboardDto>(`/rewards/leaderboards/${id(boardId)}`, query(q)),
  /** GET /rewards/grants: prizes approved for me */
  grants: () => get<ItemsDto<RewardGrantDto>>('/rewards/grants'),

  /** GET /passport/me: profile, verified skills and achievements */
  passport: () => get<PassportMeDto>('/passport/me'),
  /** GET /passport/me/portfolio: whether the public page is on, and its URL */
  passportPortfolio: () => get<PassportPortfolioDto>('/passport/me/portfolio'),
  /** GET /passport/me/achievements?status=&page=&per_page= (newest first) */
  passportAchievements: (
    q: { status?: string; page?: number; per_page?: number } = {},
  ) =>
    get<PagedDto<PassportAchievementDto>>(
      '/passport/me/achievements',
      query(q),
    ),
  /** GET /passport/me/profile: official details, headline, bio, links, interests */
  passportProfile: () => get<PassportProfileDto>('/passport/me/profile'),
  /** GET /passport/me/skills: verified and self-reported */
  passportSkills: () => get<PassportSkillsDto>('/passport/me/skills'),
  /** GET /passport/categories → { items } */
  passportCategories: () =>
    get<ItemsDto<PassportCategoryDto>>('/passport/categories'),
  /** GET /passport/me/achievements/{id}: details, evidence, history, reviews */
  passportAchievement: (achievementId: number | string) =>
    get<PassportAchievementDetailDto>(
      `/passport/me/achievements/${id(achievementId)}`,
    ),
  /** GET /passport/evidence/{id}: an uploaded file as base64 */
  passportEvidenceFile: (evidenceId: number | string) =>
    get<PassportEvidenceFileDto>(`/passport/evidence/${id(evidenceId)}`),

  // Passport writes (same routes and bodies as the web app's passport client)
  /** PATCH /passport/me/profile: headline, bio, interests, links */
  updatePassportProfile: (body: PassportProfileBodyDto) =>
    patch<PassportProfileDto>('/passport/me/profile', body),
  /** PUT /passport/me/skills { skills }: the self-reported list (replaces it) */
  savePassportSkills: (skills: PassportSelfSkillDto[]) =>
    put<PassportSkillsDto>('/passport/me/skills', { skills }),
  /** PUT /passport/me/portfolio: public page on / off, slug, sections */
  savePassportPortfolio: (body: PassportPortfolioBodyDto) =>
    put<PassportPortfolioDto>('/passport/me/portfolio', body),
  /** POST /passport/me/achievements: a new claim (a draft until submitted) */
  createPassportAchievement: (body: PassportClaimBodyDto) =>
    post<PassportAchievementDetailDto>('/passport/me/achievements', body),
  /** PATCH /passport/me/achievements/{id} (with expected_version) */
  updatePassportAchievement: (
    achievementId: number | string,
    body: PassportClaimBodyDto,
  ) =>
    patch<PassportAchievementDetailDto>(
      `/passport/me/achievements/${id(achievementId)}`,
      body,
    ),
  /** DELETE /passport/me/achievements/{id}: withdraw a draft */
  withdrawPassportAchievement: (achievementId: number | string) =>
    del<unknown>(`/passport/me/achievements/${id(achievementId)}`),
  /** POST /passport/me/achievements/{id}/evidence: a link or a file (base64, max 3 MB) */
  addPassportEvidence: (
    achievementId: number | string,
    body: PassportEvidenceBodyDto,
  ) =>
    post<PassportAchievementDetailDto | null>(
      `/passport/me/achievements/${id(achievementId)}/evidence`,
      body,
    ),
  /** DELETE /passport/me/achievements/{id}/evidence/{evidenceId} */
  removePassportEvidence: (
    achievementId: number | string,
    evidenceId: number | string,
  ) =>
    del<PassportAchievementDetailDto | null>(
      `/passport/me/achievements/${id(achievementId)}/evidence/${id(
        evidenceId,
      )}`,
    ),
  /** POST /passport/me/achievements/{id}/submit { expected_version, declaration } */
  submitPassportAchievement: (
    achievementId: number | string,
    expectedVersion: number,
  ) =>
    post<PassportAchievementDetailDto | null>(
      `/passport/me/achievements/${id(achievementId)}/submit`,
      { expected_version: expectedVersion, declaration: true },
    ),
  /** POST /passport/me/achievements/{id}/correction { reason } (10+ characters) */
  requestPassportCorrection: (achievementId: number | string, reason: string) =>
    post<unknown>(
      `/passport/me/achievements/${id(achievementId)}/correction`,
      { reason },
    ),
  /** GET /me/github: whether GitHub is set up and connected */
  github: () => get<GithubStatusDto>('/me/github'),
  /** POST /me/github/connect → { url } to open; GitHub returns to istquest://github */
  githubConnect: () =>
    post<{ url: string }>('/me/github/connect', {
      return_url: 'istquest://github',
    }),
};

/** Learning paths ("Learn" in the web app; ist-legacy /lp/*). Reads, plus completing an exercise and the MCQ quiz. Code labs stay on the web. */
export const lpApi = {
  dashboard: () => get<LpDashboardDto>('/lp/dashboard'),
  paths: () => get<LpPathsDto>('/lp/paths'),
  journey: (pathId?: number | null) =>
    get<LpJourneyDto>('/lp/journey', pathQuery(pathId)),
  subject: (subjectId: number | string, pathId?: number | null) =>
    get<LpSubjectDto>(`/lp/journey/${id(subjectId)}`, pathQuery(pathId)),
  exercise: (exerciseId: number | string, pathId?: number | null) =>
    get<LpExerciseDto>(`/lp/exercise/${id(exerciseId)}`, pathQuery(pathId)),
  /** reading, video and PDF exercises: mark as done */
  complete: (exerciseId: number | string, pathId?: number | null) =>
    post<LpCompleteDto>(`/lp/exercise/${id(exerciseId)}/complete`, {
      path_id: pathId ?? undefined,
    }),
  quiz: (exerciseId: number | string, pathId?: number | null) =>
    get<LpQuizDto>(`/lp/mcq/${id(exerciseId)}`, pathQuery(pathId)),
  /** answers: question id → chosen option indexes */
  submitQuiz: (
    exerciseId: number | string,
    answers: Record<string, number[]>,
    pathId?: number | null,
  ) =>
    post<LpQuizResultDto>(`/lp/mcq/${id(exerciseId)}`, {
      answers,
      path_id: pathId ?? undefined,
    }),
  ledger: () => get<LpLedgerDto>('/lp/xp-ledger'),
  overall: () => get<LpLeaderboardDto>('/lp/leaderboard/overall'),
  weekly: (weekOffset = 0) =>
    get<LpLeaderboardDto>('/lp/leaderboard/weekly', {
      week_offset: weekOffset,
    }),
};

export const questApi = {
  // Appeals (contests, assessments, integrity decisions)
  appeals: () => get<QuestAppealsDto>('/quest/appeals'),
  withdrawAppeal: (appealId: number | string) =>
    post<{ appeal: QuestAppealDto }>(`/quest/appeals/${id(appealId)}/withdraw`),
  // Home and profile
  access: () => get<QuestAccessDto>('/quest/access'),
  /** The campus-office request behind the "Access blocked" screen. */
  accessRequest: () => get<QuestAccessRequestStateDto>('/quest/access/request'),
  /** 201 new, 200 while one is pending (`replayed`). Note up to 1,000 characters. */
  requestAccess: (note?: string) =>
    post<QuestAccessRequestSentDto>(
      '/quest/access/request',
      note ? { note } : {},
    ),
  me: () => get<QuestMeDto>('/quest/me'),
  updateProfile: (body: {
    display_alias?: string | null;
    public_opt_out?: boolean;
  }) => put<{ ok: true }>('/quest/me/profile', body),
  home: () => get<QuestHomeDto>('/quest/home'),
  streak: () => get<QuestStreakDto>('/quest/streak'),

  // Practice (Code Lab)
  runtimes: () => get<ItemsDto<QuestRuntimeDto>>('/quest/runtimes'),
  problems: (q?: ProblemsQuery) =>
    get<PagedDto<QuestProblemListItemDto>>('/quest/problems', query(q)),
  /** ref = id or slug */
  problem: (ref: number | string, ctx?: Partial<QuestContext>) =>
    get<QuestProblemDto>(`/quest/problems/${id(ref)}`, query(ctx)),
  bookmark: (problemId: number | string, on: boolean) =>
    on
      ? post<{ bookmarked: boolean }>(
          `/quest/problems/${id(problemId)}/bookmark`,
        )
      : del<{ bookmarked: boolean }>(
          `/quest/problems/${id(problemId)}/bookmark`,
        ),
  draft: (q: { problem_id: number; runtime: string } & Partial<QuestContext>) =>
    get<QuestDraftDto>('/quest/drafts', query(q)),
  /** 409 qst_conflict when another device saved first */
  saveDraft: (body: SaveDraftBodyDto) =>
    put<{ revision: number; saved_at: string }>('/quest/drafts', body),
  run: (body: RunBodyDto) => post<QueuedDto>('/quest/runs', body),
  runResult: (runId: number | string) =>
    get<QuestRunDto>(`/quest/runs/${id(runId)}`),
  submit: (body: SubmitBodyDto) =>
    post<QuestSubmissionDto>('/quest/submissions', body),
  submissions: (q?: SubmissionsQuery) =>
    get<PagedDto<QuestSubmissionDto>>('/quest/submissions', query(q)),
  submission: (sid: number | string) =>
    get<QuestSubmissionDto>(`/quest/submissions/${id(sid)}`),
  practiceSummary: () => get<QuestMetricsDto>('/quest/practice-summary'),
  assignments: () => get<ItemsDto<QuestAssignmentDto>>('/quest/assignments'),
  assignment: (aid: number | string) =>
    get<QuestAssignmentDto>(`/quest/assignments/${id(aid)}`),

  // Contests, teams, ICPC
  contests: (when?: 'upcoming' | 'past') =>
    get<ItemsDto<QuestContestDto>>('/quest/contests', query({ when })),
  contest: (cid: number | string) =>
    get<QuestContestDto>(`/quest/contests/${id(cid)}`),
  registerContest: (cid: number | string, teamId?: number) =>
    post<QuestRegistrationDto>(`/quest/contests/${id(cid)}/register`, {
      accept_rules: true,
      ...(teamId ? { team_id: teamId } : {}),
    }),
  withdrawContest: (cid: number | string) =>
    post<{ ok: true }>(`/quest/contests/${id(cid)}/withdraw`),
  /** 409 qst_not_started before the contest starts */
  scoreboard: (cid: number | string) =>
    get<QuestScoreboardDto>(`/quest/contests/${id(cid)}/scoreboard`),
  analysis: (cid: number | string) =>
    get<QuestContestAnalysisDto>(`/quest/contests/${id(cid)}/analysis`),
  teams: () =>
    get<{ teams: QuestTeamDto[]; invites: QuestTeamInviteDto[] }>(
      '/quest/teams',
    ),
  createTeam: (body: {
    name: string;
    context_type: 'contest' | 'icpc' | 'hackathon' | 'general';
    context_id?: number;
  }) => post<QuestTeamDto>('/quest/teams', body),
  team: (tid: number | string) => get<QuestTeamDto>(`/quest/teams/${id(tid)}`),
  inviteToTeam: (tid: number | string, user: string | number) =>
    post<{ id: number; user_id: number; name: string }>(
      `/quest/teams/${id(tid)}/invite`,
      { user },
    ),
  lockTeam: (tid: number | string) =>
    post<QuestTeamDto>(`/quest/teams/${id(tid)}/lock`),
  leaveTeam: (tid: number | string) =>
    post<{ ok: true }>(`/quest/teams/${id(tid)}/leave`),
  respondInvite: (inviteId: number | string, accept: boolean) =>
    post<{ status: string; team?: QuestTeamDto }>(
      `/quest/team-invites/${id(inviteId)}/${accept ? 'accept' : 'decline'}`,
    ),
  icpc: () => get<QuestIcpcDto>('/quest/icpc'),
  applyCohort: (cohortId: number | string, answers: Record<string, string>) =>
    post<{ id: number; status: string; replayed: boolean }>(
      `/quest/icpc/cohorts/${id(cohortId)}/apply`,
      { answers },
    ),

  // Mini Quests
  miniQuests: () => get<ItemsDto<QuestMiniQuestDto>>('/quest/mini-quests'),
  /** occurrence id; 404 while the occurrence hasn't opened */
  miniQuest: (occurrenceId: number | string) =>
    get<QuestMiniQuestDto>(`/quest/mini-quests/${id(occurrenceId)}`),

  // Skill levels, assessments, programs, mentor (read only)
  mastery: () =>
    get<{ skills: QuestSkillDto[]; server_time: string }>('/quest/mastery'),
  assessments: () => get<ItemsDto<QuestAssessmentDto>>('/quest/assessments'),
  /** "Find my level": the open diagnostic (or null) and my latest suggestions. */
  diagnostic: () => get<QuestDiagnosticStateDto>('/quest/diagnostic'),
  /** Same paper as startAttempt (201 new, 200 resumed); then saveAnswers / submitAttempt. 404 qst_no_diagnostic */
  startDiagnostic: (accessCode?: string) =>
    post<QuestAttemptPaperDto>(
      '/quest/diagnostic',
      accessCode ? { access_code: accessCode } : {},
    ),
  /** 201 new attempt, 200 + `resumed` for the open one. 403 qst_not_open / qst_closed, 409 qst_no_attempts_left … */
  startAttempt: (assessmentId: number | string, accessCode?: string) =>
    post<QuestAttemptPaperDto>(
      `/quest/assessments/${id(assessmentId)}/attempts`,
      accessCode ? { access_code: accessCode } : {},
    ),
  /** Any state, with the saved answers (resume after a restart). */
  attempt: (attemptId: number | string) =>
    get<QuestAttemptPaperDto>(`/quest/assessments/attempts/${id(attemptId)}`),
  /** Partial saves are fine. 409 qst_attempt_closed once time is up. */
  saveAnswers: (
    attemptId: number | string,
    answers: Record<string, AttemptAnswerDto>,
  ) =>
    put<QuestSaveAnswersDto>(
      `/quest/assessments/attempts/${id(attemptId)}/answers`,
      { answers },
    ),
  /** Saves `answers` first when given. Safe to call twice. */
  submitAttempt: (
    attemptId: number | string,
    answers?: Record<string, AttemptAnswerDto>,
  ) =>
    post<QuestSubmitAttemptDto>(
      `/quest/assessments/attempts/${id(attemptId)}/submit`,
      answers ? { answers } : {},
    ),
  programs: () => get<ItemsDto<QuestProgramDto>>('/quest/programs'),
  /** questions, stages, my application, milestones, report weeks, reviews, PRs */
  program: (programId: number | string) =>
    get<QuestProgramDetailDto>(`/quest/programs/${id(programId)}`),
  /** every program type; answers keyed by question index. 409 qst_closed, 422 qst_missing_answers */
  applyProgram: (
    programId: number | string,
    answers: Record<string, string>,
    teamId?: number,
  ) =>
    post<{
      application: NonNullable<QuestProgramDetailDto['application']>;
      replayed: boolean;
    }>(`/quest/programs/${id(programId)}/apply`, {
      answers,
      ...(teamId ? { team_id: teamId } : {}),
    }),
  /** 201 new, 200 edit of the same week. 409 qst_report_locked */
  submitWeeklyReport: (
    programId: number | string,
    body: {
      week?: string;
      done: string;
      next: string;
      blockers?: string;
      hours?: number;
    },
  ) =>
    post<{ report: QuestWeeklyReportDto }>(
      `/quest/programs/${id(programId)}/reports`,
      body,
    ),
  /** 409 qst_pr_taken, 422 qst_bad_pr_url */
  addPullRequest: (
    programId: number | string,
    body: { url: string; title?: string },
  ) =>
    post<{ pull_request: QuestPullRequestDto; existing: boolean }>(
      `/quest/programs/${id(programId)}/pull-requests`,
      body,
    ),
  /** text needed for responded and disputed. 409 qst_review_resolved */
  respondToReview: (
    reviewId: number | string,
    response: 'acknowledged' | 'responded' | 'disputed',
    text?: string,
  ) =>
    post<{ review: QuestMentorReviewDto }>(
      `/quest/mentor/reviews/${id(reviewId)}/response`,
      { response, ...(text ? { text } : {}) },
    ),
  interview: (cohortId: number | string) =>
    get<QuestInterviewDto>(`/quest/icpc/cohorts/${id(cohortId)}/interview`),
  /** 409 qst_too_late, qst_slot_full */
  bookInterview: (cohortId: number | string, slotId: number) =>
    post<{
      booking: NonNullable<QuestInterviewDto['my_booking']>;
      moved: boolean;
      replayed: boolean;
    }>(`/quest/icpc/cohorts/${id(cohortId)}/interview`, { slot: slotId }),
  cancelInterview: (cohortId: number | string) =>
    del<{ booking: unknown; cancelled: true; replayed: boolean }>(
      `/quest/icpc/cohorts/${id(cohortId)}/interview`,
    ),
  hackathons: () => get<ItemsDto<QuestHackathonDto>>('/quest/hackathons'),
  hackathon: (idOrSlug: number | string) =>
    get<QuestHackathonDetailDto>(`/quest/hackathons/${id(idOrSlug)}`),
  registerHackathon: (
    idOrSlug: number | string,
    body: { team_id?: number; statement_id?: number } = {},
  ) =>
    post<{ registration: QuestHackathonRegistrationDto; replayed: boolean }>(
      `/quest/hackathons/${id(idOrSlug)}/register`,
      { accept_rules: true, ...body },
    ),
  withdrawHackathon: (idOrSlug: number | string) =>
    post<{ ok: boolean; registration: QuestHackathonRegistrationDto }>(
      `/quest/hackathons/${id(idOrSlug)}/withdraw`,
    ),
  mentor: () => get<QuestMentorDto>('/quest/mentor'),

  // My mentor: questions and tasks (10 writes a minute)
  mentorQuestion: (qid: number | string) =>
    get<QuestMentorThreadDto>(`/quest/mentor/questions/${id(qid)}`),
  /** 201 new thread. A task has one thread: asking again adds to it (200). 422 qst_no_mentor */
  askMentor: (body: {
    subject?: string;
    body: string;
    context: 'task' | 'milestone' | 'general';
    context_id?: number;
  }) => post<QuestMentorThreadDto>('/quest/mentor/questions', body),
  /** 409 qst_thread_closed when staff closed the thread */
  replyMentor: (qid: number | string, body: string) =>
    post<QuestMentorThreadDto>(`/quest/mentor/questions/${id(qid)}/messages`, {
      body,
    }),
  markMentorRead: (qid: number | string) =>
    post<{ ok: boolean; id: number; unread: false }>(
      `/quest/mentor/questions/${id(qid)}/read`,
    ),
  setMentorQuestionStatus: (
    qid: number | string,
    status: 'resolve' | 'reopen',
  ) =>
    post<QuestMentorThreadDto>(`/quest/mentor/questions/${id(qid)}/${status}`),
  mentorTask: (tid: number | string) =>
    get<QuestMentorTaskDetailDto>(`/quest/mentor/tasks/${id(tid)}`),
  /** At least one of note / link. 409 qst_bad_status when it can't be submitted now. */
  submitMentorTask: (
    tid: number | string,
    body: { note?: string; link?: string },
  ) =>
    post<QuestMentorTaskDetailDto>(
      `/quest/mentor/tasks/${id(tid)}/submit`,
      body,
    ),
  replyMentorTask: (tid: number | string, body: string) =>
    post<QuestMentorTaskDetailDto>(`/quest/mentor/tasks/${id(tid)}/messages`, {
      body,
    }),
};

/** Polls `fetch` until `done(result)`: every 1 s, then every 2.5 s after ~10 s. */
export async function pollUntil<T>(
  fetch: () => Promise<T>,
  done: (value: T) => boolean,
  opts: { timeoutMs?: number; signal?: { cancelled: boolean } } = {},
): Promise<T> {
  const started = Date.now();
  const timeoutMs = opts.timeoutMs ?? 90_000;
  const isJest = typeof jest !== 'undefined';
  for (;;) {
    const value = await fetch();
    if (done(value) || opts.signal?.cancelled) return value;
    const elapsed = Date.now() - started;
    if (elapsed > timeoutMs) return value;
    const wait = isJest ? 0 : elapsed < 10_000 ? 1000 : 2500;
    await new Promise<void>(resolve => setTimeout(resolve, wait));
  }
}
