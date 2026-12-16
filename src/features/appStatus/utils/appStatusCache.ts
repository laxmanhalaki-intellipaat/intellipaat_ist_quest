import { storage } from '@services/storage/mmkv';
import { logger } from '@utils/logger';
import type { AppConfig } from '../models/appStatus.types';

const CONFIG_KEY = 'appStatus.config';
const LATER_KEY = 'appStatus.updateLater';

/** "Later" on the update dialog hides it for this long (or until a newer build). */
export const REMIND_AFTER_MS = 24 * 60 * 60 * 1000;

export type CachedConfig = { config: AppConfig; fetchedAt: number };

function read<T>(key: string): T | null {
  try {
    const raw = storage.getString(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (e) {
    logger.warn('[appStatus] bad cache', key, e);
    return null;
  }
}

/** Last config from the server: used when offline, and for the first paint. */
export const readCachedConfig = () => read<CachedConfig>(CONFIG_KEY);
export const writeCachedConfig = (value: CachedConfig) =>
  storage.set(CONFIG_KEY, JSON.stringify(value));

type Later = { build: number; at: number };

/** The update dialog was dismissed for `build` less than 24 h ago. */
export function isUpdateSnoozed(build: number, now = Date.now()): boolean {
  const later = read<Later>(LATER_KEY);
  return !!later && later.build >= build && now - later.at < REMIND_AFTER_MS;
}

export const snoozeUpdate = (build: number, now = Date.now()) =>
  storage.set(LATER_KEY, JSON.stringify({ build, at: now } satisfies Later));
