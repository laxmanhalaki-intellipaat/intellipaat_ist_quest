import { Platform } from 'react-native';
import { apiClient, endpoints, handleResponse } from '@services/api';
import { coreApi, questApi } from '@services/api/quest';
import { secureStorage } from '@services/storage/secureStorage';
import type { AccessRequestInfo, AccessSummary } from '../models/auth.types';
import type {
  AccessDto,
  MeDto,
  SsoRequestDto,
  SsoResponseDto,
} from './auth.dto';
import {
  toAccess,
  toAccessRequest,
  toSession,
  type Session,
} from './auth.mappers';

const bearer = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});

export const authApi = {
  /** POST /auth/login: LMS username / email + password (ist-core). */
  async login(username: string, password: string): Promise<Session> {
    return toSession(
      await coreApi.login({
        login: username,
        password,
        device: Platform.OS === 'ios' ? 'ios' : 'android',
      }),
    );
  },
  /**
   * POST /auth/sso: exchanges the one-use token from the LMS link
   * (istquest://sso?token=…) for app tokens. Answers like /auth/login.
   */
  async ssoExchange(token: string): Promise<Session> {
    const body: SsoRequestDto = {
      token,
      device: Platform.OS === 'ios' ? 'ios' : 'android',
    };
    return toSession(
      handleResponse(
        await apiClient.post<SsoResponseDto>(endpoints.auth.sso, body),
      ),
    );
  },
  /**
   * GET /quest/access for a session that isn't saved yet (its token is passed
   * explicitly, the interceptor can't see it), plus the class label from /me
   * and the number of skill goals for the SSO steps (both best effort).
   */
  async access(session: Session): Promise<AccessSummary> {
    const auth = bearer(session.tokens.accessToken);
    const [access, me] = await Promise.all([
      apiClient
        .get<AccessDto>(endpoints.auth.access, {}, auth)
        .then(handleResponse),
      apiClient
        .get<MeDto>(endpoints.auth.me, {}, auth)
        .then(handleResponse)
        .catch(() => null),
    ]);
    let goals = 0;
    if (access.allowed) {
      goals = await apiClient
        .get<{ skills: { source: string }[] }>(
          endpoints.skills.mastery,
          {},
          auth,
        )
        .then(handleResponse)
        .then(r => r.skills.filter(s => s.source === 'target').length)
        .catch(() => 0);
    }
    return toAccess(access, me, goals);
  },
  /** GET /quest/access/request: the student's campus-office request, if any. */
  async accessRequest(): Promise<AccessRequestInfo> {
    return toAccessRequest(await questApi.accessRequest());
  },
  /**
   * POST /quest/access/request: asks the campus office for Quest access
   * (200 with the pending one when already asked), then the new state.
   */
  async requestAccess(note?: string): Promise<AccessRequestInfo> {
    await questApi.requestAccess(note);
    return toAccessRequest(await questApi.accessRequest());
  },
  /**
   * POST /auth/forgot-password: emails a 6-digit code. The answer is the same
   * whether or not the account exists.
   */
  async forgotPassword(
    login: string,
  ): Promise<{ message: string; expiresIn: number; resendAfter: number }> {
    const r = await coreApi.forgotPassword(login);
    return {
      message: r.message,
      expiresIn: r.expires_in,
      resendAfter: r.resend_after,
    };
  },
  /** POST /auth/reset-password: answers like login (signed in, other sessions end). */
  async resetPassword(
    login: string,
    code: string,
    newPassword: string,
  ): Promise<Session> {
    return toSession(
      await coreApi.resetPassword({
        login,
        code,
        new_password: newPassword,
        device: Platform.OS === 'ios' ? 'ios' : 'android',
      }),
    );
  },
  /**
   * POST /auth/change-password: the old tokens stop working, so the new pair
   * is saved straight away. Other devices are signed out by the server.
   */
  async changePassword(current: string, next: string): Promise<void> {
    const session = toSession(
      await coreApi.changePassword({
        current_password: current,
        new_password: next,
        device: Platform.OS === 'ios' ? 'ios' : 'android',
      }),
    );
    await secureStorage.setTokens(session.tokens);
  },
  /** POST /auth/logout { refresh_token }: revokes this device's session. */
  async logout(): Promise<void> {
    const tokens = await secureStorage.getTokens();
    if (!tokens?.refreshToken) return; // nothing to revoke
    await coreApi.logout(tokens.refreshToken);
  },
};
