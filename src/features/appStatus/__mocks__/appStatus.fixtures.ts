import type { AppConfigDto, PlatformConfigDto } from '../api/appStatus.dto';

const platform = (storeUrl: string): PlatformConfigDto => ({
  current: { version: '1.0.0', build: 1 },
  min_stable: { version: '1.0.0', build: 1 },
  store_url: storeUrl,
  release_notes: [],
  maintenance: {
    enabled: false,
    title: null,
    message: null,
    starts_at: null,
    ends_at: null,
    bypass_user_ids: [],
  },
});

/** getAppConfig with nothing to do (build 1 everywhere, no maintenance). */
export function buildAppConfigDto(): AppConfigDto {
  return {
    server_time: new Date().toISOString(),
    updated_at: '2026-11-23T11:30:00+05:30',
    platforms: {
      ios: platform('https://apps.apple.com/app/id0000000000'),
      android: platform(
        'https://play.google.com/store/apps/details?id=com.intellipaat.myist',
      ),
    },
  };
}
