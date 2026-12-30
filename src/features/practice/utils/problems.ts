import type {
  Problem,
  ProblemFilters,
  ProblemStatus,
} from '../models/practice.types';

export const EMPTY_FILTERS: ProblemFilters = {
  query: '',
  difficulty: '',
  skillId: '',
  sort: '',
};

/**
 * Search matches the title or topic (case-insensitive); the chips narrow by level.
 * `ids`: the server's answer for the chosen skill and sort order; null = as loaded.
 */
export function filterProblems(
  problems: Problem[],
  f: ProblemFilters,
  ids: string[] | null = null,
): Problem[] {
  const q = f.query.trim().toLowerCase();
  const byId = ids && new Map(problems.map(p => [p.id, p]));
  const ordered =
    ids && byId
      ? ids.map(id => byId.get(id)).filter(p => p !== undefined)
      : problems;
  return ordered.filter(
    p =>
      (!q || `${p.title} ${p.topic}`.toLowerCase().includes(q)) &&
      (!f.difficulty || p.difficulty === f.difficulty),
  );
}

export const hasFilters = (f: ProblemFilters) =>
  Boolean(f.query.trim() || f.difficulty || f.skillId || f.sort);

export const STATUS_LABEL: Record<ProblemStatus, string> = {
  solved: 'Solved',
  tried: 'Tried',
  new: 'New',
};

/** "DSA L2 · Hashing · ~15 min"; parts the API doesn't send are left out ("DSA · Hashing"). */
export const problemMeta = (p: Problem, withTime = true) =>
  [
    [p.skill, p.level].filter(Boolean).join(' '),
    p.topic,
    withTime && p.minutes > 0 ? `~${p.minutes} min` : '',
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * Problem row subtitle: "Python L3 · graphs · bfs · ~30 min". The tags as sent
 * (else the problem type), as on the web, with the skill, level and time the
 * API adds in front and behind.
 */
export const rowMeta = (p: Problem) =>
  [
    [p.skill, p.level].filter(Boolean).join(' '),
    p.tags.length ? p.tags.join(' · ') : p.problemType.replace(/_/g, ' '),
    p.minutes > 0 ? `~${p.minutes} min` : '',
  ]
    .filter(Boolean)
    .join(' · ');
