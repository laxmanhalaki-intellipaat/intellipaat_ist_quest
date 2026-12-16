import type {
  CoreMeDto,
  QuestAssessmentDto,
  QuestHomeDto,
  QuestMentorDto,
  QuestMiniQuestDto,
  QuestSkillDto,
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
  /** GET /quest/mini-quests/{id} of today's open quest: its problems */
  openQuest: QuestMiniQuestDto | null;
  /** GET /quest/mastery → skills */
  skills: QuestSkillDto[];
  /** GET /quest/mentor */
  mentor: QuestMentorDto | null;
  /** GET /quest/assessments → items */
  assessments: QuestAssessmentDto[];
  /** GET /quest/submissions (latest first): "Continue where you stopped" */
  submissions: QuestSubmissionDto[];
};
