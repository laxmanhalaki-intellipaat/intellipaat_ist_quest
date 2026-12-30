import { env } from '@config/env';
import { errorCode, getErrorMessage } from '@services/api';
import { lpApi } from '@services/api/quest';
import type { LpQuiz } from '../models/learnPath.types';
import {
  mapBoard,
  mapExercise,
  mapHome,
  mapJourney,
  mapLedger,
  mapPaths,
  mapQuiz,
  mapSubject,
} from './learnPath.mappers';

/** A screen's data, or the server's "locked" message (403 lp_locked). */
export type Lockable<T> =
  | { locked: false; data: T }
  | { locked: true; message: string };

async function lockable<T>(load: () => Promise<T>): Promise<Lockable<T>> {
  try {
    return { locked: false, data: await load() };
  } catch (e) {
    if (errorCode(e) === 'lp_locked')
      return { locked: true, message: getErrorMessage(e) };
    throw e;
  }
}

export const learnPathApi = {
  home: async () => mapHome(await lpApi.dashboard()),
  /**
   * The Learn tab: the student's skills (required) and the dashboard: current
   * level, XP, comeback bonus (null when it can't load).
   */
  skills: async () => {
    const [paths, home] = await Promise.all([
      lpApi.paths(),
      lpApi.dashboard().catch(() => null),
    ]);
    return { paths: mapPaths(paths), home: home ? mapHome(home) : null };
  },
  /** one skill with its levels */
  journey: async (pathId: number) => mapJourney(await lpApi.journey(pathId)),
  subject: (subjectId: string | number, pathId?: number | null) =>
    lockable(async () => mapSubject(await lpApi.subject(subjectId, pathId))),
  exercise: (exerciseId: string | number, pathId?: number | null) =>
    lockable(async () => mapExercise(await lpApi.exercise(exerciseId, pathId))),
  /** XP earned for marking it done (null when the server doesn't say) */
  complete: async (exerciseId: number, pathId?: number | null) => {
    const r = await lpApi.complete(exerciseId, pathId);
    const xp =
      typeof r.earnedXp === 'number'
        ? r.earnedXp
        : typeof r.xpEarned === 'number'
        ? r.xpEarned
        : null;
    return { xp };
  },
  quiz: async (exerciseId: number, pathId?: number | null) =>
    mapQuiz(await lpApi.quiz(exerciseId, pathId)),
  submitQuiz: async (
    exerciseId: number,
    answers: Record<string, number[]>,
    pathId?: number | null,
  ): Promise<LpQuiz> =>
    mapQuiz(await lpApi.submitQuiz(exerciseId, answers, pathId)),
  ledger: async () => mapLedger(await lpApi.ledger()),
  board: async (mode: 'overall' | 'weekly', weekOffset = 0) =>
    mapBoard(
      mode === 'overall'
        ? await lpApi.overall()
        : await lpApi.weekly(weekOffset),
    ),
};

const webBase = () => env.WEB_APP_URL.replace(/\/+$/, '');

/** The exercise on the web app (code labs are solved there for now). */
export const webExerciseUrl = (exerciseId: number, pathId?: number | null) =>
  `${webBase()}/quest/learn/exercise/${exerciseId}${
    pathId ? `?path=${pathId}` : ''
  }`;

/** The web app's Learn page. */
export const webLearnUrl = () => `${webBase()}/quest/learn`;
