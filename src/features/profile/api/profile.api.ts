import { istPost, istUpload } from '@services/api';
import { coreApi, questApi } from '@services/api/quest';
import type { AccountSummary } from '../models/account.types';
import type {
  IstUserStatus,
  ProfileUpdate,
  StudentProfile,
} from '../models/profile.types';
import type { CheckIstUserDto } from './profile.dto';
import {
  toAccountFromProfile,
  toIstUserStatus,
  toProfileFromMe,
} from './profile.mappers';

export const profileApi = {
  /** Account menu: identity from GET /me (no fees / tickets API). */
  async getAccount(): Promise<AccountSummary> {
    return toAccountFromProfile(await profileApi.getProfile());
  },
  /** GET /me + the mentor's name from GET /quest/mentor (best effort). */
  async getProfile(): Promise<StudentProfile> {
    const [me, mentor] = await Promise.all([
      coreApi.me(),
      questApi.mentor().catch(() => null),
    ]);
    return toProfileFromMe(me, mentor?.mentor?.name ?? null);
  },
  /**
   * Legacy IST API (needs the old LMS login token): not reachable with an
   * ist-core session and not used by any screen. Kept until a profile edit
   * route exists in ist-core.
   */
  async updateProfile(u: ProfileUpdate): Promise<void> {
    await istUpload<unknown>(
      'ist_user',
      'updateProfile',
      {
        first_name: u.firstName,
        last_name: u.lastName,
        mobile_number: u.phone,
      },
      { avatar: u.avatar },
    );
  },
  /** Legacy IST API, unused by the screens (see updateProfile). */
  async checkIstUser(): Promise<IstUserStatus> {
    return toIstUserStatus(
      await istPost<CheckIstUserDto>('ist_user', 'checkIstUser'),
    );
  },
};
