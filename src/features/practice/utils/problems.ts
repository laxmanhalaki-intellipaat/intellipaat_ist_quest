import type {
  Problem,
  ProblemFilters,
  ProblemStatus,
} from '../models/practice.types';

export const EMPTY_FILTERS: ProblemFilters = {
  query: '',
  difficulty: '',
  skill: '',
};

/** Search matches the title or topic (case-insensitive); chips narrow by level and skill. */
export function filterProblems(
  problems: Problem[],
  f: ProblemFilters,
): Problem[] {
  const q = f.query.trim().toLowerCase();
  return problems.filter(
    p =>
      (!q || `${p.title} ${p.topic}`.toLowerCase().includes(q)) &&
      (!f.difficulty || p.difficulty === f.difficulty) &&
      (!f.skill || p.skill === f.skill),
  );
}

export const hasFilters = (f: ProblemFilters) =>
  Boolean(f.query.trim() || f.difficulty || f.skill);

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

/** Skill chips from the problems' own skills, in first-seen order. */
export const skillChips = (problems: Problem[]) => [
  { key: '', label: 'All skills' },
  ...[...new Set(problems.map(p => p.skill).filter(Boolean))].map(s => ({
    key: s,
    label: s,
  })),
];
