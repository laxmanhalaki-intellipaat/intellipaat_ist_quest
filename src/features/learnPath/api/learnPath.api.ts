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
  /** the path page: dashboard + the path's subjects + the student's paths */
  path: async (pathId?: number | null) => {
    const [home, journey, paths] = await Promise.all([
      lpApi.dashboard(),
      lpApi.journey(pathId),
      lpApi.paths(),
    ]);
    return {
      home: mapHome(home),
      journey: mapJourney(journey),
      paths: mapPaths(paths),
    };
  },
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

/** The web app's Learn page with the learning-path courses. */
export const webLearnUrl = () => `${webBase()}/quest/learn?view=courses`;
