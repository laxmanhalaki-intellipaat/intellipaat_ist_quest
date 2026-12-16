import type {
  AppConfig,
  AppGateDecision,
  AppPlatform,
} from '../models/appStatus.types';

type Input = {
  platform: AppPlatform;
  /** this app's build number */
  build: number;
  /** "now" on the server's clock (ms) — see serverNow() */
  now: number;
  /** logged-in user, for the maintenance bypass list */
  userId: string | null;
};

const time = (iso: string | null) => (iso ? Date.parse(iso) : NaN);

/**
 * docs/IST-Mobile-API-Documentation.md §8: maintenance first, then force update
 * (build < min_stable.build), then suggested update (build < current.build).
 */
export function decide(
  config: AppConfig,
  { platform, build, now, userId }: Input,
): AppGateDecision {
  const p = config.platforms[platform];
  if (!p) return { kind: 'none' };

  const m = p.maintenance;
  const started = !m.startsAt || !(now < time(m.startsAt));
  const notEnded = !m.endsAt || now < time(m.endsAt);
  const bypassed = !!userId && m.bypassUserIds.includes(userId);
  if (m.enabled && started && notEnded && !bypassed) {
    return {
      kind: 'maintenance',
      title: m.title,
      message: m.message,
      endsAt: m.endsAt,
    };
  }

  // build 0 = unknown (bad config or device info): never block on it
  if (build > 0 && build < p.minStable.build)
    return { kind: 'force', config: p };
  if (build > 0 && build < p.current.build)
    return { kind: 'optional', config: p };
  return { kind: 'none' };
}

/**
 * The server's clock now: its time when the config was fetched plus the time
 * passed since on this device (the phone's own clock can be wrong).
 */
export function serverNow(
  config: AppConfig,
  fetchedAt: number,
  deviceNow = Date.now(),
): number {
  const server = Date.parse(config.serverTime);
  if (!Number.isFinite(server)) return deviceNow;
  return server + Math.max(0, deviceNow - fetchedAt);
}
