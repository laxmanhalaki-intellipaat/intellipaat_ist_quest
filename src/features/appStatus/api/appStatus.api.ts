import { toApiError } from '@services/api';
import {
  istClient,
  unwrapIstEnvelope,
  type IstEnvelope,
} from '@services/api/ist';
import type { AppConfig } from '../models/appStatus.types';
import type { AppConfigDto } from './appStatus.dto';
import { toAppConfig } from './appStatus.mappers';

export const appStatusApi = {
  /**
   * Force update / suggested update / maintenance settings for both platforms.
   * Public (no user_id + auth_key), so it works on the splash and login screens.
   */
  async getAppConfig(): Promise<AppConfig> {
    const res = await istClient.post<IstEnvelope<AppConfigDto>>(
      '/V1/ist_app.php?type=getAppConfig',
      '',
    );
    const body = res.data;
    if (!res.ok || !body || typeof body !== 'object' || !('status' in body)) {
      throw toApiError(res);
    }
    return toAppConfig(unwrapIstEnvelope(body));
  },
};
