/** ist_app.php?type=getAppConfig → data (docs/IST-Mobile-API-Documentation.md §8.1) */
export type AppVersionRefDto = {
  version?: string | null;
  build?: number | string | null;
};

export type PlatformMaintenanceDto = {
  enabled?: boolean | number | string | null;
  title?: string | null;
  message?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  bypass_user_ids?: (number | string)[] | null;
};

export type PlatformConfigDto = {
  current?: AppVersionRefDto | null;
  min_stable?: AppVersionRefDto | null;
  store_url?: string | null;
  release_notes?: string[] | null;
  maintenance?: PlatformMaintenanceDto | null;
};

export type AppConfigDto = {
  server_time?: string | null;
  updated_at?: string | null;
  platforms?: {
    ios?: PlatformConfigDto | null;
    android?: PlatformConfigDto | null;
  } | null;
};
