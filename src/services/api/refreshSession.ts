import { create } from 'apisauce';
import { env } from '@config/env';
import { secureStorage } from '@services/storage/secureStorage';
import { endpoints } from './endpoints';
import { ApiError, errorCode } from './errors';
import { handleResponse } from './handleResponse';
import type { AuthTokensDto } from './quest/questDtos';

/** Separate client so the refresh call never goes through the 401 interceptor. */
const refreshClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
});

/** Pauses before trying again after istc_refresh_rotated. */
const ROTATED_WAITS_MS = [1000, 2000];

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(() => resolve(), ms));

/**
 * POST /auth/refresh: saves the new token pair and returns the access token.
 * The server rotates the refresh token every time. 409 istc_refresh_rotated
 * means the token was refreshed a moment ago: wait, then try again with
 * whatever is saved by then.
 */
export async function refreshSession(
  waits: number[] = ROTATED_WAITS_MS,
): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    const current = await secureStorage.getTokens();
    if (!current?.refreshToken)
      throw new ApiError('No refresh token', 'unauthorized', 401);
    try {
      const dto = handleResponse(
        await refreshClient.post<AuthTokensDto>(endpoints.auth.refresh, {
          refresh_token: current.refreshToken,
        }),
      );
      await secureStorage.setTokens({
        accessToken: dto.access_token,
        refreshToken: dto.refresh_token,
      });
      return dto.access_token;
    } catch (e) {
      if (errorCode(e) !== 'istc_refresh_rotated' || attempt >= waits.length)
        throw e;
      await wait(waits[attempt]);
    }
  }
}

/**
 * Whether a failed refresh means the student must sign in again: only when
 * the server refused the token. A lost connection, a timeout, a server error
 * or istc_refresh_rotated keeps the session.
 */
export function isSessionOver(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return (
    error.status === 401 ||
    (error.status === 403 && !!errorCode(error)?.startsWith('istc_'))
  );
}
