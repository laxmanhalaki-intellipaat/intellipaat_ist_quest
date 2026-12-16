import { questApi } from '@services/api/quest';
import type { Diagnostic, Skill } from '../models/skills.types';
import { toDiagnostic, toSkill } from './skills.mappers';

export const skillsApi = {
  /** GET /quest/mastery: levels, targets, the next level's topics and steps. */
  getSkills: async (): Promise<Skill[]> =>
    (await questApi.mastery()).skills.filter(s => !s.exempt).map(toSkill),
  /** GET /quest/diagnostic (+ /quest/mastery for skill keys and level names). */
  getDiagnostic: async (): Promise<Diagnostic> => {
    const [d, m] = await Promise.all([
      questApi.diagnostic(),
      questApi.mastery().catch(() => null),
    ]);
    return toDiagnostic(d, m?.skills ?? []);
  },
};
