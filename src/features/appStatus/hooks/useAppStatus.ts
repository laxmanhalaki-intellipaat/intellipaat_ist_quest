import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { selectUser } from '@features/auth';
import { useAppSelector } from '@store/hooks';
import { logger } from '@utils/logger';
import { appStatusApi } from '../api/appStatus.api';
import type { AppGateDecision } from '../models/appStatus.types';
import { getAppInfo } from '../utils/appInfo';
import {
  isUpdateSnoozed,
  readCachedConfig,
  snoozeUpdate,
  writeCachedConfig,
  type CachedConfig,
} from '../utils/appStatusCache';
import { decide, serverNow } from '../utils/decide';

/** Re-check when the app comes back to the foreground, at most this often. */
export const RECHECK_AFTER_MS = 15 * 60 * 1000;

/**
 * Force update / suggested update / maintenance (ist_app.getAppConfig).
 *
 * - First paint uses the last saved config (no waiting on the network), then it
 *   is refreshed in the background.
 * - Re-checked when the app returns to the foreground (every time while blocked,
 *   e.g. back from the store; otherwise at most every 15 min).
 * - The call failing never blocks anyone: the saved config (or none) is used.
 */
export function useAppStatus() {
  const user = useAppSelector(selectUser);
  const userId = user ? String(user.id) : null;
  const app = useMemo(getAppInfo, []);

  const [cached, setCached] = useState<CachedConfig | null>(readCachedConfig);
  const [checking, setChecking] = useState(false);
  const [snoozedBuild, setSnoozedBuild] = useState<number | null>(null);
  const lastFetch = useRef(0);

  const refresh = useCallback(async () => {
    lastFetch.current = Date.now();
    setChecking(true);
    try {
      const value = {
        config: await appStatusApi.getAppConfig(),
        fetchedAt: Date.now(),
      };
      writeCachedConfig(value);
      setCached(value);
    } catch (e) {
      logger.warn('[appStatus] getAppConfig failed, using the saved config', e);
    } finally {
      setChecking(false);
    }
  }, []);

  const decision: AppGateDecision = useMemo(() => {
    if (!cached) return { kind: 'none' };
    return decide(cached.config, {
      platform: app.platform,
      build: app.build,
      now: serverNow(cached.config, cached.fetchedAt),
      userId,
    });
  }, [cached, app, userId]);

  const blocked = decision.kind === 'maintenance' || decision.kind === 'force';

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      if (blocked || Date.now() - lastFetch.current > RECHECK_AFTER_MS)
        refresh();
    });
    return () => sub.remove();
  }, [blocked, refresh]);

  const optionalBuild =
    decision.kind === 'optional' ? decision.config.current.build : null;
  const showUpdateDialog =
    optionalBuild !== null &&
    snoozedBuild !== optionalBuild &&
    !isUpdateSnoozed(optionalBuild);

  return {
    decision,
    showUpdateDialog,
    checking,
    retry: refresh,
    /** "Maybe Later" on the suggested update: hidden for 24 h or until a newer build */
    later: useCallback(() => {
      if (optionalBuild === null) return;
      snoozeUpdate(optionalBuild);
      setSnoozedBuild(optionalBuild);
    }, [optionalBuild]),
  };
}
