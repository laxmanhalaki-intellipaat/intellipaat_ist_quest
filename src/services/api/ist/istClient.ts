import { create } from 'apisauce';
import { env } from '@config/env';
import { logger } from '@utils/logger';
import { ApiError, toApiError } from '../errors';
import type {
  IstCredentials,
  IstEnvelope,
  IstFile,
  IstModule,
  IstParams,
} from './istTypes';

/** Separate client: form-encoded POSTs with user_id + auth_key, no Bearer token. */
export const istClient = create({
  baseURL: env.IST_API_URL,
  timeout: env.API_TIMEOUT,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/x-www-form-urlencoded',
  },
});

if (__DEV__) {
  istClient.addMonitor(res => {
    logger.debug(
      `[ist] POST ${res.config?.url} → ${res.status} ${
        (res.data as { status_code?: number } | undefined)?.status_code ?? ''
      }`,
    );
  });
}

type IstAuthConfig = {
  /** user_id + auth_key of the logged-in student, or null when logged out. */
  getCredentials: () => Promise<IstCredentials | null>;
  /** status_code 300 (auth_key mismatch) or "Invalid user." → log the user out. */
  onAuthFailure: () => void;
};

let authConfig: IstAuthConfig | null = null;

/** Wired from app/bootstrap so services never import features. */
export function configureIstAuth(config: IstAuthConfig | null) {
  authConfig = config;
}

/** The logged-in user's user_id + auth_key (= login_token), or null. */
export async function getSessionCredentials(): Promise<IstCredentials | null> {
  return authConfig ? authConfig.getCredentials() : null;
}

/** An IST envelope error. `code` is LearnPath's data.error_code (LOCKED, NOT_FOUND…). */
export class IstApiError extends ApiError {
  constructor(
    message: string,
    kind: ApiError['kind'],
    public readonly statusCode: number,
    public readonly code: string | null,
    data?: unknown,
  ) {
    super(message, kind, statusCode, data);
    this.name = 'IstApiError';
  }
}

function kindFor(statusCode: number): ApiError['kind'] {
  switch (statusCode) {
    case 300:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'notFound';
    case 503:
      return 'server';
    default:
      return statusCode >= 500 ? 'server' : 'client';
  }
}

/** x-www-form-urlencoded body. Written by hand: RN's URLSearchParams is incomplete. */
export function encodeForm(fields: IstParams): string {
  return Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => {
      const value = typeof v === 'object' ? JSON.stringify(v) : String(v);
      return `${encodeURIComponent(k)}=${encodeURIComponent(value)}`;
    })
    .join('&');
}

function isEnvelope(
  data: unknown,
  statusCodeOnly = false,
): data is IstEnvelope<unknown> {
  return (
    !!data &&
    typeof data === 'object' &&
    (statusCodeOnly || 'status' in data) &&
    'status_code' in data
  );
}

/**
 * Some older LMS routes (assignment.php) judge success by status_code 200
 * alone and may leave `status` out: read them as status "1".
 */
const lenient = <T>(body: IstEnvelope<T>): IstEnvelope<T> =>
  body.status_code === 200 && !('status' in body && body.status != null)
    ? { ...body, status: '1' }
    : body;

/** Unwraps an envelope: returns `data` on success, throws IstApiError otherwise. */
export function unwrapIstEnvelope<T>(body: IstEnvelope<T>): T {
  const ok = String(body.status) === '1' && body.status_code === 200;
  if (ok) return body.data;

  const statusCode = Number(body.status_code) || 0;
  // status "0" + 200 is "Invalid user." (user_id doesn't exist)
  const kind = statusCode === 200 ? 'unauthorized' : kindFor(statusCode);
  const data = body.data as { error_code?: unknown } | null | undefined;
  const code =
    data && typeof data === 'object' && typeof data.error_code === 'string'
      ? data.error_code
      : null;
  const message =
    typeof body.message === 'string' && body.message.length > 0
      ? body.message
      : 'Something went wrong. Please try again.';
  throw new IstApiError(message, kind, statusCode, code, body.data);
}

/**
 * POST `V1/<module>.php?type=<type>` with user_id + auth_key and returns `data`.
 * Throws ApiError (network / HTTP) or IstApiError (envelope status "0").
 */
export async function istPost<T>(
  module: IstModule,
  type: string,
  params: IstParams = {},
  /** explicit user_id + auth_key, e.g. right after login (before the session is saved) */
  as?: IstCredentials,
  options: {
    /** LMS course APIs also want the login token as a `login_token` header */
    loginTokenHeader?: boolean;
    /** success = status_code 200 even without `status` (assignment.php) */
    statusCodeOnly?: boolean;
  } = {},
): Promise<T> {
  const credentials =
    as ?? (authConfig ? await authConfig.getCredentials() : null);
  if (!credentials) {
    throw new ApiError(
      'Your session has expired. Please log in again.',
      'unauthorized',
    );
  }
  const body = encodeForm({
    ...params,
    user_id: credentials.userId,
    auth_key: credentials.authKey,
  });
  const res = await istClient.post<IstEnvelope<T>>(
    `/V1/${module}.php?type=${encodeURIComponent(type)}`,
    body,
    options.loginTokenHeader
      ? {
          headers: {
            login_token: credentials.authKey,
            'X-Requested-With': 'mobile_API',
          },
        }
      : undefined,
  );
  if (!isEnvelope(res.data, options.statusCodeOnly)) throw toApiError(res);

  try {
    return unwrapIstEnvelope(
      options.statusCodeOnly ? lenient(res.data) : res.data,
    );
  } catch (e) {
    if (!as && e instanceof IstApiError && e.kind === 'unauthorized') {
      authConfig?.onAuthFailure();
    }
    throw e;
  }
}

/**
 * Multipart POST (file uploads) to `V1/<module>.php?type=<type>` with user_id,
 * auth_key and the login_token header. Same envelope / errors as istPost.
 */
export async function istUpload<T>(
  module: IstModule,
  type: string,
  fields: Record<string, string | null | undefined>,
  files: Record<string, IstFile | null | undefined> = {},
  options: {
    /** success = status_code 200 even without `status` (assignment.php) */
    statusCodeOnly?: boolean;
  } = {},
): Promise<T> {
  const credentials = authConfig ? await authConfig.getCredentials() : null;
  if (!credentials) {
    throw new ApiError(
      'Your session has expired. Please log in again.',
      'unauthorized',
    );
  }
  const body = new FormData();
  Object.entries({
    ...fields,
    user_id: credentials.userId,
    auth_key: credentials.authKey,
  }).forEach(([k, v]) => {
    if (v !== undefined && v !== null) body.append(k, v);
  });
  Object.entries(files).forEach(([k, file]) => {
    // RN's FormData takes { uri, name, type } for files
    if (file) body.append(k, file as unknown as Blob);
  });
  const res = await istClient.post<IstEnvelope<T>>(
    `/V1/${module}.php?type=${encodeURIComponent(type)}`,
    body,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
        login_token: credentials.authKey,
        'X-Requested-With': 'mobile_API',
      },
    },
  );
  if (!isEnvelope(res.data, options.statusCodeOnly)) throw toApiError(res);
  try {
    return unwrapIstEnvelope(
      options.statusCodeOnly ? lenient(res.data) : res.data,
    );
  } catch (e) {
    // only a real session error logs out: status "0" + 200 may just be a
    // rejected form (e.g. invalid phone) here
    if (e instanceof IstApiError && e.statusCode === 300) {
      authConfig?.onAuthFailure();
    }
    throw e;
  }
}
