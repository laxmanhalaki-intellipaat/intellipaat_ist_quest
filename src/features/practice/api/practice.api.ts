import {
  parseServerDate,
  questApi,
  type QuestProblemListItemDto,
} from '@services/api/quest';
import type { PracticeOverview, ProblemSet } from '../models/practice.types';
import {
  toAssignmentDetail,
  toPracticeOverview,
  toQuestDetail,
} from './practice.mappers';

const PAGE = 100;

/** Every page of GET /quest/problems (max 100 a page). */
async function allProblems(): Promise<QuestProblemListItemDto[]> {
  const first = await questApi.problems({ page: 1, per_page: PAGE });
  const items = [...first.items];
  const pages = Math.ceil(first.total / PAGE);
  for (let page = 2; page <= pages; page++) {
    items.push(...(await questApi.problems({ page, per_page: PAGE })).items);
  }
  return items;
}

export const practiceApi = {
  /**
   * GET /quest/problems + /quest/mini-quests + /quest/streak + /quest/home
   * (assignments for "For you", the same source as the web's Practice page).
   */
  async getOverview(): Promise<PracticeOverview> {
    const [problems, mini, streak, home] = await Promise.all([
      allProblems(),
      questApi.miniQuests(),
      questApi.streak(),
      questApi.home().catch(() => null),
    ]);
    return toPracticeOverview({
      problems,
      miniQuests: mini.items,
      streak,
      assignments: home?.assignments ?? [],
      now: parseServerDate(mini.server_time) ?? Date.now(),
    });
  },
  /** GET /quest/mini-quests/{occurrenceId}: the quest overview with its problems */
  async getQuest(questId: string): Promise<ProblemSet> {
    return toQuestDetail(await questApi.miniQuest(questId));
  },
  /** GET /quest/assignments/{id}: the task overview with its problems */
  async getAssignment(assignmentId: string): Promise<ProblemSet> {
    return toAssignmentDetail(
      await questApi.assignment(assignmentId),
      Date.now(),
    );
  },
  /** POST (save) / DELETE (unsave) /quest/problems/{id}/bookmark */
  async setBookmark(problemId: string, saved: boolean): Promise<void> {
    await questApi.bookmark(problemId, saved);
  },
};
