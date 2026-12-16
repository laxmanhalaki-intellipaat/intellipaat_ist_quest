import { env } from '@config/env';

/** Countdown clock: 6138 s → "1:42:18"; pad=true → "01:42:18" (room). Never negative. */
export function formatClock(seconds: number, pad = false): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const hh = pad ? String(h).padStart(2, '0') : String(h);
  return `${hh}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Spoken form for screen readers: "1 hour 42 minutes left". */
export function clockLabel(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts = [];
  if (h) parts.push(`${h} hour${h === 1 ? '' : 's'}`);
  parts.push(`${m} minute${m === 1 ? '' : 's'}`);
  return `${parts.join(' ')} left`;
}

/** 0 – 1 share of seats taken (0 when unknown). */
export function capacityRatio(
  c: { taken: number; total: number } | null,
): number {
  if (!c || c.total <= 0) return 0;
  return Math.min(1, c.taken / c.total);
}

export const isFull = (c: { taken: number; total: number } | null) =>
  !!c && c.total > 0 && c.taken >= c.total;

/** Spots taken including this student's new registration (not yet in server data). */
export function withRegistration(
  c: { taken: number; total: number } | null,
  registeredNow: boolean,
) {
  if (!c || !registeredNow) return c;
  return { ...c, taken: Math.min(c.total, c.taken + 1) };
}

/**
 * Where teams submit rounds in the IST web app (the app has no submission API
 * yet, backend item B4). The web app has one hackathons page and no
 * per-hackathon route, so this is {WEB_APP_URL}/quest/hackathons.
 */
export const hackathonWebUrl = (_slug?: string) =>
  `${env.WEB_APP_URL.replace(/\/+$/, '')}/quest/hackathons`;
