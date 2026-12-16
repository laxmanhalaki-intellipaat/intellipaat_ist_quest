import { Platform } from 'react-native';
import DeviceInfo from 'react-native-nitro-device-info/compat';
import { logger } from '@utils/logger';
import type { AppPlatform } from '../models/appStatus.types';

/**
 * This install: platform, display version and build number, from
 * react-native-nitro-device-info (a Nitro module, so it works on the New
 * Architecture; react-native-device-info's bridge module doesn't on RN 0.88).
 * Its `compat` entry mirrors react-native-device-info's API.
 *
 * The native object is created on first use, so a build without it (old install)
 * throws here, inside the try: the app then runs without version checks.
 * build 0 = unknown, which never triggers a force or suggested update.
 */
export function getAppInfo(): {
  platform: AppPlatform;
  version: string;
  build: number;
} {
  const platform: AppPlatform = Platform.OS === 'ios' ? 'ios' : 'android';
  try {
    const build = Number(DeviceInfo.getBuildNumber());
    return {
      platform,
      version: DeviceInfo.getVersion(),
      build: Number.isFinite(build) && build > 0 ? build : 0,
    };
  } catch (e) {
    logger.warn('[appStatus] cannot read the app version', e);
    return { platform, version: '', build: 0 };
  }
}
