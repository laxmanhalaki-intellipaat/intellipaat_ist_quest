import {
  parseServerDate,
  questApi,
  type QuestMiniQuestDto,
  type QuestProblemListItemDto,
} from '@services/api/quest';
import type { PracticeOverview } from '../models/practice.types';
import { toPracticeOverview } from './practice.mappers';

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
   * GET /quest/problems + /quest/mini-quests (+ the detail of each open one,
   * for its problems) + /quest/streak + /quest/home (assignments for "For
   * you", the same source as the web's Practice page).
   */
  async getOverview(): Promise<PracticeOverview> {
    const [problems, mini, streak, home] = await Promise.all([
      allProblems(),
      questApi.miniQuests(),
      questApi.streak(),
      questApi.home().catch(() => null),
    ]);
    const open = mini.items.filter(q => q.window === 'open');
    const details: Record<number, QuestMiniQuestDto | null> = {};
    await Promise.all(
      open.map(q =>
        questApi
          .miniQuest(q.id)
          .then(d => (details[q.id] = d))
          .catch(() => (details[q.id] = null)),
      ),
    );
    return toPracticeOverview({
      problems,
      miniQuests: mini.items,
      details,
      streak,
      assignments: home?.assignments ?? [],
      now: parseServerDate(mini.server_time) ?? Date.now(),
    });
  },
  /** POST (save) / DELETE (unsave) /quest/problems/{id}/bookmark */
  async setBookmark(problemId: string, saved: boolean): Promise<void> {
    await questApi.bookmark(problemId, saved);
  },
};
