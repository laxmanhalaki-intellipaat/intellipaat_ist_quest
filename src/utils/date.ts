import dayjs, { type ConfigType } from 'dayjs';

export const DATE_KEY_FORMAT = 'YYYY-MM-DD';

/** "2026-10-07" — stable key for per-day caches */
export const toDateKey = (d: ConfigType = undefined) =>
  dayjs(d).format(DATE_KEY_FORMAT);

/** Calendar-day difference (ignores time of day). 0 = same day. */
export const daysBetween = (from: ConfigType, to: ConfigType) =>
  dayjs(to).startOf('day').diff(dayjs(from).startOf('day'), 'day');

/** "09:00" + "10:00" → "09:00 – 10:00" */
export const formatTimeRange = (start: string, end: string) =>
  `${start} – ${end}`;

/** ISO → "2:00 PM" */
export const formatTime12 = (iso: ConfigType) => dayjs(iso).format('h:mm A');

/** "Today" · "Tomorrow" · "Yesterday" · "Fri, 23 Oct" */
export function dayLabel(
  date: ConfigType,
  now: ConfigType = undefined,
): string {
  const diff = daysBetween(now, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return dayjs(date).format('ddd, D MMM');
}

/**
 * Countdown label for upcoming items:
 * "Today" · "Tomorrow" · "In 3 days" · "In 1 wk" · "In 10 days" · "In 2 wks"
 */
export function relativeDayLabel(
  date: ConfigType,
  now: ConfigType = undefined,
): string {
  const days = daysBetween(now, date);
  if (days < 0) return 'Ended';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days % 7 === 0) {
    const weeks = days / 7;
    return `In ${weeks} ${weeks === 1 ? 'wk' : 'wks'}`;
  }
  if (days < 14) return `In ${days} days`;
  return `In ${Math.floor(days / 7)} wks`;
}
