import { useEffect } from 'react';
import { getFcmToken } from '@services/push/fcmToken';
import { useAppSelector } from '@store/hooks';
import { logger } from '@utils/logger';
import { selectIsLoggedIn } from '../store/auth.selectors';

/**
 * Push token sync, once per app open after sign-in. The Quest push endpoint
 * isn't defined yet: this only reads the token so wiring it later is one line.
 */
export function useFcmTokenSync() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  useEffect(() => {
    if (!isLoggedIn) return;
    getFcmToken()
      .then(token => logger.debug('[push] token ready', Boolean(token)))
      .catch(() => {});
  }, [isLoggedIn]);
}
