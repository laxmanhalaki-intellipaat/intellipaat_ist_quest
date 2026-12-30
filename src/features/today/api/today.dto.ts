import type {
  CoreMeDto,
  LpDashboardDto,
  LpPathsDto,
  QuestAssessmentDto,
  QuestHomeDto,
  QuestMentorDto,
  QuestSubmissionDto,
} from '@services/api/quest';

/**
 * Everything Today is built from. GET /quest/home is required; the rest is
 * best effort (null / [] when a call fails) so one slow module doesn't blank
 * the screen.
 */
export type TodaySourcesDto = {
  home: QuestHomeDto;
  /** GET /me: the greeting */
  me: CoreMeDto | null;
  /** GET /lp/paths: the student's skills */
  paths: LpPathsDto | null;
  /** GET /lp/dashboard → currentSubject: the level the student is on */
  currentLevel: LpDashboardDto['currentSubject'];
  /** GET /quest/mentor */
  mentor: QuestMentorDto | null;
  /** GET /quest/assessments → items */
  assessments: QuestAssessmentDto[];
  /** GET /quest/submissions (latest first): "Continue where you stopped" */
  submissions: QuestSubmissionDto[];
};
