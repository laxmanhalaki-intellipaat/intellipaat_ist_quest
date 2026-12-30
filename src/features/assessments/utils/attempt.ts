import type { PaperSection } from '../models/assessments.types';

/** 1805 s → "30:05"; a day or more (no time limit) → "2d 5h"; never negative. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s >= 86_400)
    return `${Math.floor(s / 86_400)}d ${Math.floor((s % 86_400) / 3600)}h`;
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Whole seconds until `endsAt` (epoch ms), 0 once it's past. */
export const secondsLeft = (endsAt: number, now: number) =>
  Math.max(0, Math.ceil((endsAt - now) / 1000));

/** Index of the section a question belongs to (0 when out of range). */
export function sectionIndexOf(
  question: number,
  sections: PaperSection[],
): number {
  const i = sections.findIndex(s => question >= s.from && question < s.to);
  return i < 0 ? 0 : i;
}

export type AttemptSummary = {
  answered: number;
  unanswered: number;
  flagged: number;
};

export function summarize(
  total: number,
  answers: Record<number, number>,
  flags: Record<number, boolean>,
): AttemptSummary {
  const answered = Object.keys(answers).filter(k => Number(k) < total).length;
  return {
    answered,
    unanswered: total - answered,
    flagged: Object.values(flags).filter(Boolean).length,
  };
}
