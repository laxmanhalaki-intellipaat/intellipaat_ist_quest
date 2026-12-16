/** 2480 → "2,480"; signed: 20 → "+20", -20 → "-20" (Indian grouping like the LMS). */
export function formatXp(n: number, signed = false): string {
  const s = Math.abs(n).toLocaleString('en-IN');
  if (!signed) return n < 0 ? `-${s}` : s;
  return `${n < 0 ? '-' : '+'}${s}`;
}

/** Splits a flat day list into weeks (columns of 7), oldest first. */
export function toWeeks<T>(days: T[], perWeek = 7): T[][] {
  const weeks: T[][] = [];
  for (let i = 0; i < days.length; i += perWeek)
    weeks.push(days.slice(i, i + perWeek));
  return weeks;
}
