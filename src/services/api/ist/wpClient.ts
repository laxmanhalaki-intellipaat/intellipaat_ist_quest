import { create } from 'apisauce';
import { env } from '@config/env';
import { toApiError } from '../errors';
import { unwrapIstEnvelope } from './istClient';
import type { IstEnvelope } from './istTypes';

/**
 * WordPress REST API (`{WP_API_URL}/<route>`), used for login. Same envelope as
 * the IST APIs; bodies are multipart form-data.
 */
export const wpClient = create({
  baseURL: env.WP_API_URL,
  timeout: env.API_TIMEOUT,
  headers: { Accept: 'application/json', 'X-Requested-With': 'mobile_API' },
});

/** POSTs form fields as multipart and returns `data`, or throws ApiError / IstApiError. */
export async function wpPost<T>(
  route: string,
  fields: Record<string, string>,
  /** extra headers, e.g. the user's `login_token` for logged-in routes */
  headers: Record<string, string> = {},
): Promise<T> {
  return (await wpPostWithMessage<T>(route, fields, headers)).data;
}

/** Like wpPost, plus the envelope's `message` (e.g. a success text to show as is). */
export async function wpPostWithMessage<T>(
  route: string,
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): Promise<{ data: T; message: string | null }> {
  const body = new FormData();
  Object.entries(fields).forEach(([k, v]) => body.append(k, v));
  const res = await wpClient.post<IstEnvelope<T>>(route, body, {
    headers: { 'Content-Type': 'multipart/form-data', ...headers },
  });
  const envelope = res.data as IstEnvelope<T> | undefined;
  if (!envelope || typeof envelope !== 'object' || !('status' in envelope)) {
    throw toApiError(res);
  }
  const data = unwrapIstEnvelope(envelope);
  const message =
    typeof envelope.message === 'string' ? envelope.message.trim() : '';
  return { data, message: message || null };
}

/**
 * POSTs a JSON body and returns the raw response body (no IST envelope — the
 * quiz routes answer `{ status: true, data }` / `{ message }`). Throws ApiError
 * on network / HTTP failures only.
 */
export async function wpPostJson<T>(
  route: string,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await wpClient.post<T>(route, body, {
    headers: { 'Content-Type': 'application/json', ...headers },
  });
  if (!res.ok || res.data == null) throw toApiError(res);
  return res.data;
}
