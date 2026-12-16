export type AppPlatform = 'ios' | 'android';

export type AppVersionRef = { version: string; build: number };

export type PlatformMaintenance = {
  enabled: boolean;
  title: string | null;
  message: string | null;
  /** ISO 8601; null = from now */
  startsAt: string | null;
  /** ISO 8601; null = until switched off */
  endsAt: string | null;
  /** logged-in testers let through during maintenance */
  bypassUserIds: string[];
};

export type PlatformConfig = {
  /** newest build live in the store → below it: suggest an update */
  current: AppVersionRef;
  /** oldest build still allowed → below it: force an update */
  minStable: AppVersionRef;
  storeUrl: string;
  releaseNotes: string[];
  maintenance: PlatformMaintenance;
};

/** ist_app.getAppConfig (docs/IST-Mobile-API-Documentation.md §8.1) */
export type AppConfig = {
  /** server clock at the time of the response (ISO 8601) */
  serverTime: string;
  updatedAt: string | null;
  platforms: Record<AppPlatform, PlatformConfig | null>;
};

/** What the app has to do with the config, worked out on the device. */
export type AppGateDecision =
  | { kind: 'none' }
  | {
      kind: 'maintenance';
      title: string | null;
      message: string | null;
      endsAt: string | null;
    }
  | { kind: 'force'; config: PlatformConfig }
  | { kind: 'optional'; config: PlatformConfig };
