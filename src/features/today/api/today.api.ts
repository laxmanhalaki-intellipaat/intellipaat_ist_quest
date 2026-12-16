import { coreApi, questApi } from '@services/api/quest';
import type { TodayDashboard } from '../models/today.types';
import type { TodaySourcesDto } from './today.dto';
import { toTodayDashboard } from './today.mappers';

const orNull = <T>(p: Promise<T>) => p.catch(() => null);

export const todayApi = {
  /**
   * GET /quest/home (required) + /me, /quest/mastery, /quest/mentor,
   * /quest/assessments, /quest/submissions and today's open Mini Quest (best effort).
   */
  async getDashboard(): Promise<TodayDashboard> {
    const [home, me, mastery, mentor, assessments, submissions] =
      await Promise.all([
        questApi.home(),
        orNull(coreApi.me()),
        orNull(questApi.mastery()),
        orNull(questApi.mentor()),
        orNull(questApi.assessments()),
        orNull(questApi.submissions({ per_page: 20 })),
      ]);
    const open = home.mini_quests.find(q => q.window === 'open');
    const openQuest = open ? await orNull(questApi.miniQuest(open.id)) : null;
    const src: TodaySourcesDto = {
      home,
      me,
      openQuest,
      skills: mastery?.skills ?? [],
      mentor,
      assessments: assessments?.items ?? [],
      submissions: submissions?.items ?? [],
    };
    return toTodayDashboard(src);
  },
  /** Plan ticks have no API (the plan is derived): kept on the device. */
  async setPlanStep(_index: number, _done: boolean): Promise<void> {},
  /** POST /quest/mentor/questions/{id}/read (the note is the question's last reply). */
  async markNoteRead(noteId: string): Promise<void> {
    await questApi.markMentorRead(noteId);
  },
};
