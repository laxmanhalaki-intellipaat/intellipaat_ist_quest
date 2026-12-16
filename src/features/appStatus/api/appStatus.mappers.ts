import type {
  AppConfig,
  AppVersionRef,
  PlatformConfig,
} from '../models/appStatus.types';
import type {
  AppConfigDto,
  AppVersionRefDto,
  PlatformConfigDto,
} from './appStatus.dto';

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const orNull = (v: unknown) => str(v) || null;

function toVersionRef(dto: AppVersionRefDto | null | undefined): AppVersionRef {
  const build = Number(dto?.build);
  return {
    version: str(dto?.version),
    // a missing / bad build can never trigger an update
    build: Number.isFinite(build) && build > 0 ? Math.floor(build) : 0,
  };
}

const truthy = (v: unknown) =>
  v === true || v === 1 || v === '1' || v === 'true';

function toPlatformConfig(
  dto: PlatformConfigDto | null | undefined,
): PlatformConfig | null {
  if (!dto) return null;
  const m = dto.maintenance ?? {};
  return {
    current: toVersionRef(dto.current),
    minStable: toVersionRef(dto.min_stable),
    storeUrl: str(dto.store_url),
    releaseNotes: (dto.release_notes ?? []).map(str).filter(Boolean),
    maintenance: {
      enabled: truthy(m.enabled),
      title: orNull(m.title),
      message: orNull(m.message),
      startsAt: orNull(m.starts_at),
      endsAt: orNull(m.ends_at),
      bypassUserIds: (m.bypass_user_ids ?? []).map(id => String(id)),
    },
  };
}

export function toAppConfig(dto: AppConfigDto | null | undefined): AppConfig {
  return {
    serverTime: str(dto?.server_time) || new Date().toISOString(),
    updatedAt: orNull(dto?.updated_at),
    platforms: {
      ios: toPlatformConfig(dto?.platforms?.ios),
      android: toPlatformConfig(dto?.platforms?.android),
    },
  };
}
