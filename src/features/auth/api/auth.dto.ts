import type {
  AuthTokensDto,
  CoreMeDto,
  LoginBodyDto,
  QuestAccessDto,
} from '@services/api/quest';

/** POST {API_URL}/auth/login (ist-core). `login` is the LMS username or email. */
export type LoginRequestDto = LoginBodyDto;

/** /auth/login and /auth/refresh → tokens + user (the refresh token rotates). */
export type LoginResponseDto = AuthTokensDto;

/**
 * POST {API_URL}/auth/sso { token, device }: the one-use token from the LMS
 * "IST Quest" link. Answers like /auth/login; errors are istc_sso_invalid,
 * istc_sso_expired, istc_sso_used (401), istc_sso_no_account (403) and
 * istc_sso_off (503).
 */
export type SsoRequestDto = { token: string; device?: 'android' | 'ios' };
export type SsoResponseDto = AuthTokensDto;

/** GET {API_URL}/quest/access */
export type AccessDto = QuestAccessDto;

/** GET {API_URL}/me: the class label on the SSO steps */
export type MeDto = CoreMeDto;
