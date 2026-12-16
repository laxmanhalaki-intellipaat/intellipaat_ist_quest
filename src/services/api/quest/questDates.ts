import dayjs, { type Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

/** India Standard Time: UTC+05:30 all year (no daylight saving). */
const IST_OFFSET_MINUTES = 330;

/** ISO 8601 (UTC) → epoch ms, or null for empty / bad input. */
export function parseServerDate(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * A server date in India time, for display ("Fri, 18 Dec · 11:59 PM"). The
 * API sends UTC; the campus is in India, whatever the phone's time zone is.
 */
export function toIst(iso: string | number | Date): Dayjs {
  return dayjs(iso).utcOffset(IST_OFFSET_MINUTES);
}
