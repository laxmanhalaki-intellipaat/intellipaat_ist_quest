/**
 * Real responses from the IST test server (14–15 Dec 2026, account
 * "teststudent"; tokens replaced). The dev mock API and Jest serve these, so
 * mappers are exercised against the real shapes. Refresh them by calling the
 * routes again; keep the file names (route → file in questMock.ts).
 */
import type {
  AuthTokensDto,
  CoreMeDto,
  ItemsDto,
  NotificationsDto,
  PagedDto,
  QuestAccessDto,
  QuestAssessmentDto,
  QuestAssignmentDto,
  QuestAttemptPaperDto,
  QuestContestAnalysisDto,
  QuestContestDto,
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
  QuestRuntimeDto,
  QuestScoreboardDto,
  QuestSkillDto,
  QuestStreakDto,
  QuestSubmissionDto,
  QuestTeamDto,
  QuestTeamInviteDto,
  PassportAchievementDto,
  QuestAccessRequestStateDto,
  QuestDiagnosticStateDto,
  PassportMeDto,
  QuestAppealsDto,
  PassportPortfolioDto,
  RewardBadgesDto,
  RewardBoardDto,
  RewardGrantDto,
  RewardLeaderboardDto,
  RewardMeDto,
  RewardPrivacyDto,
  RewardTxDto,
  GithubStatusDto,
  LpDashboardDto,
  LpExerciseDto,
  LpJourneyDto,
  LpLeaderboardDto,
  LpLedgerDto,
  LpPathsDto,
  LpQuizDto,
  LpSubjectDto,
  PassportAchievementDetailDto,
  PassportCategoryDto,
  PassportProfileDto,
  PassportSkillsDto,
  QuestHackathonDetailDto,
  QuestInterviewDto,
  QuestProgramDetailDto,
} from '../questDtos';

export const samples = {
  login: require('./auth.login.json') as AuthTokensDto,
  me: require('./me.json') as CoreMeDto,
  notifications: require('./notifications.json') as NotificationsDto,
  access: require('./quest.access.json') as QuestAccessDto,
  questMe: require('./quest.me.json') as QuestMeDto,
  home: require('./quest.home.json') as QuestHomeDto,
  streak: require('./quest.streak.json') as QuestStreakDto,
  runtimes: require('./quest.runtimes.json') as ItemsDto<QuestRuntimeDto>,
  problems:
    require('./quest.problems.json') as PagedDto<QuestProblemListItemDto>,
  problem: require('./quest.problem.json') as QuestProblemDto,
  draft: require('./quest.draft.json') as QuestDraftDto,
  submissions:
    require('./quest.submissions.json') as PagedDto<QuestSubmissionDto>,
  submission: require('./quest.submission.json') as QuestSubmissionDto,
  practiceSummary: require('./quest.practice-summary.json') as QuestMetricsDto,
  assignments:
    require('./quest.assignments.json') as ItemsDto<QuestAssignmentDto>,
  assignment: require('./quest.assignment.json') as QuestAssignmentDto,
  contests: require('./quest.contests.json') as ItemsDto<QuestContestDto>,
  contestsPast:
    require('./quest.contests-past.json') as ItemsDto<QuestContestDto>,
  contest: require('./quest.contest.json') as QuestContestDto,
  scoreboard: require('./quest.scoreboard.json') as QuestScoreboardDto,
  analysis: require('./quest.analysis.json') as QuestContestAnalysisDto,
  teams: require('./quest.teams.json') as {
    teams: QuestTeamDto[];
    invites: QuestTeamInviteDto[];
  },
  icpc: require('./quest.icpc.json') as QuestIcpcDto,
  miniQuests:
    require('./quest.mini-quests.json') as ItemsDto<QuestMiniQuestDto>,
  miniQuest: require('./quest.mini-quest.json') as QuestMiniQuestDto,
  mastery: require('./quest.mastery.json') as {
    skills: QuestSkillDto[];
    server_time: string;
  },
  assessments:
    require('./quest.assessments.json') as ItemsDto<QuestAssessmentDto>,
  /** GET /quest/assessments/attempts/1: an evaluated attempt */
  attempt: require('./quest.attempt.json') as QuestAttemptPaperDto,
  programs: require('./quest.programs.json') as ItemsDto<QuestProgramDto>,
  hackathons: require('./quest.hackathons.json') as ItemsDto<QuestHackathonDto>,
  mentor: require('./quest.mentor.json') as QuestMentorDto,
  /** GET /quest/mentor/questions/1 (about task 2, unread mentor reply) */
  mentorQuestion:
    require('./quest.mentor-question.json') as QuestMentorThreadDto,
  /** GET /quest/mentor/tasks/2 (changes requested, with its thread) */
  mentorTask: require('./quest.mentor-task.json') as QuestMentorTaskDetailDto,
  // ist-core rewards and passport (15 Dec)
  rewards: require('./rewards.me.json') as RewardMeDto,
  xpHistory: require('./rewards.transactions.json') as PagedDto<RewardTxDto>,
  badges: require('./rewards.badges.json') as RewardBadgesDto,
  privacy: require('./rewards.privacy.json') as RewardPrivacyDto,
  leaderboards:
    require('./rewards.leaderboards.json') as ItemsDto<RewardBoardDto>,
  /** board 1: all-time XP, the student is 2nd of 4 */
  leaderboard1: require('./rewards.leaderboard-1.json') as RewardLeaderboardDto,
  /** board 2: Pune campus this week, nobody ranked yet */
  leaderboard2: require('./rewards.leaderboard-2.json') as RewardLeaderboardDto,
  grants: require('./rewards.grants.json') as ItemsDto<RewardGrantDto>,
  passport: require('./passport.me.json') as PassportMeDto,
  portfolio: require('./passport.portfolio.json') as PassportPortfolioDto,
  // Phase 2 (15 Dec): diagnostic, access request, server Today plan
  diagnostic: require('./quest.diagnostic.json') as QuestDiagnosticStateDto,
  /** after the test student's real attempt (15 Dec, 13:01) */
  diagnosticDone:
    require('./quest.diagnostic-done.json') as QuestDiagnosticStateDto,
  accessRequest:
    require('./quest.access-request.json') as QuestAccessRequestStateDto,
  planToday: require('./quest.plan-today.json') as unknown,
  achievements:
    require('./passport.achievements.json') as PagedDto<PassportAchievementDto>,
  /** GET /quest/appeals: one decided contest appeal */
  appeals: require('./quest.appeals.json') as QuestAppealsDto,
  // Programs, Passport profile, learning paths (15 Dec, evening)
  /** GET /quest/programs/2: GSoC, selected mentee (milestones, reports, review, PR) */
  programGsoc: require('./quest.program-gsoc.json') as QuestProgramDetailDto,
  /** GET /quest/programs/5: ICPC squad, shortlisted, interview stage open */
  programIcpc: require('./quest.program-icpc.json') as QuestProgramDetailDto,
  /** GET /quest/programs/4: GSoC prep, applications open, can apply */
  programOpen: require('./quest.program-open.json') as QuestProgramDetailDto,
  /** GET /quest/hackathons/1: registration open, team needed */
  hackathon: require('./quest.hackathon.json') as QuestHackathonDetailDto,
  /** GET /quest/icpc/cohorts/5/interview: can book, no slots yet */
  interview: require('./quest.icpc-interview.json') as QuestInterviewDto,
  passportProfile: require('./passport.profile.json') as PassportProfileDto,
  passportSkills: require('./passport.skills.json') as PassportSkillsDto,
  passportCategories:
    require('./passport.categories.json') as ItemsDto<PassportCategoryDto>,
  /** GET /passport/me/achievements/2: verified skill level from Quest */
  passportAchievement:
    require('./passport.achievement.json') as PassportAchievementDetailDto,
  github: require('./me.github.json') as GithubStatusDto,
  lpDashboard: require('./lp.dashboard.json') as LpDashboardDto,
  lpPaths: require('./lp.paths.json') as LpPathsDto,
  lpJourney: require('./lp.journey.json') as LpJourneyDto,
  /** GET /lp/journey/1: Python Foundations, 3 of 6 done */
  lpSubject: require('./lp.subject.json') as LpSubjectDto,
  /** GET /lp/exercise/4: PDF reading, not started */
  lpExercise: require('./lp.exercise.json') as LpExerciseDto,
  /** GET /lp/exercise/1: video (YouTube iframe in contentHtml), done */
  lpExerciseVideo: require('./lp.exercise-video.json') as LpExerciseDto,
  /** GET /lp/exercise/3: MCQ quiz, done (quizId 1) */
  lpExerciseQuiz: require('./lp.exercise-quiz.json') as LpExerciseDto,
  /** GET /lp/mcq/3: submitted, 4 of 5, answers shown */
  lpQuiz: require('./lp.mcq.json') as LpQuizDto,
  lpLedger: require('./lp.xp-ledger.json') as LpLedgerDto,
  lpOverall: require('./lp.leaderboard-overall.json') as LpLeaderboardDto,
  lpWeekly: require('./lp.leaderboard-weekly.json') as LpLeaderboardDto,
};

/** A deep copy, so a test or mock can change it freely. */
export function sample<K extends keyof typeof samples>(
  key: K,
): (typeof samples)[K] {
  return JSON.parse(JSON.stringify(samples[key]));
}
