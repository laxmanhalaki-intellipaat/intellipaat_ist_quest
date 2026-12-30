import { coreApi, lpApi, questApi } from '@services/api/quest';
import type { TodayDashboard } from '../models/today.types';
import type { TodaySourcesDto } from './today.dto';
import { toTodayDashboard } from './today.mappers';

const orNull = <T>(p: Promise<T>) => p.catch(() => null);

export const todayApi = {
  /**
   * GET /quest/home (required) + /me, /lp/paths, /lp/dashboard, /quest/mentor,
   * /quest/assessments and /quest/submissions (best effort).
   */
  async getDashboard(): Promise<TodayDashboard> {
    const [home, me, paths, learn, mentor, assessments, submissions] =
      await Promise.all([
        questApi.home(),
        orNull(coreApi.me()),
        orNull(lpApi.paths()),
        orNull(lpApi.dashboard()),
        orNull(questApi.mentor()),
        orNull(questApi.assessments()),
        orNull(questApi.submissions({ per_page: 20 })),
      ]);
    const src: TodaySourcesDto = {
      home,
      me,
      paths,
      currentLevel: learn?.currentSubject ?? null,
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
