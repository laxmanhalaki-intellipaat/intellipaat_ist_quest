import React, { type ReactNode } from 'react';
import dayjs from 'dayjs';
import { Linking } from 'react-native';
import { logger } from '@utils/logger';
import { useAppStatus } from '../../hooks/useAppStatus';
import { AppStatusScreen } from '../AppStatusScreen';

const forceUpdateArt = require('@assets/images/force_update.png');
const maintenanceArt = require('@assets/images/mantainance.png');
const suggestUpdateArt = require('@assets/images/suggest_update.png');

const openStore = (url: string) => {
  if (!url) return;
  Linking.openURL(url).catch(e =>
    logger.warn('[appStatus] cannot open store', url, e),
  );
};

/** "Back by 1:00 AM" (today) · "Back by Wed, 26 Nov, 1:00 AM" */
export function backByLabel(
  endsAt: string | null,
  now = dayjs(),
): string | null {
  if (!endsAt) return null;
  const end = dayjs(endsAt);
  if (!end.isValid()) return null;
  return `Back by ${
    end.isSame(now, 'day')
      ? end.format('h:mm A')
      : end.format('ddd, D MMM, h:mm A')
  }`;
}

/**
 * Wraps the app. Maintenance and force update cover everything (navigation
 * stays mounted underneath); the suggested update can be put off with
 * "Maybe Later".
 */
export function AppGate({ children }: { children: ReactNode }) {
  const status = useAppStatus();
  const { decision } = status;

  return (
    <>
      {children}

      {decision.kind === 'maintenance' && (
        <AppStatusScreen
          illustration={maintenanceArt}
          title={decision.title ?? "We're Making Things Better!"}
          message={
            decision.message ??
            "We're working on a few things to make your experience even better. We'll be back soon!"
          }
          note={backByLabel(decision.endsAt)}
          primary={{
            label: 'Try Again',
            onPress: status.retry,
            loading: status.checking,
          }}
          testID="appStatus.maintenance"
        />
      )}

      {decision.kind === 'force' && (
        <AppStatusScreen
          illustration={forceUpdateArt}
          title="Time for an Update!"
          message="We've got a new version ready for you! Please update your app to continue enjoying all its features."
          primary={{
            label: 'Update Now',
            onPress: () => openStore(decision.config.storeUrl),
          }}
          testID="appStatus.force"
        />
      )}

      {decision.kind === 'optional' && status.showUpdateDialog && (
        <AppStatusScreen
          illustration={suggestUpdateArt}
          title="Something New is Here!"
          message="We've made some improvements and added new features. Update your app to enjoy the latest experience!"
          primary={{
            label: 'Update Now',
            onPress: () => {
              status.later(); // don't ask again straight after the store
              openStore(decision.config.storeUrl);
            },
          }}
          secondary={{ label: 'Maybe Later', onPress: status.later }}
          onBack={status.later}
          testID="appStatus.update"
        />
      )}
    </>
  );
}
