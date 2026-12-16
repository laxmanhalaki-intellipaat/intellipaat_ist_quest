import type { ApiResponse } from 'apisauce';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'client'
  | 'server'
  | 'cancelled'
  | 'unknown';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly kind: ApiErrorKind,
    public readonly status?: number,
    public readonly data?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * The server's error code of a thrown ApiError (WordPress shape
 * `{ code, message, data }`, e.g. "qst_conflict"), or null.
 */
export function errorCode(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const d = error.data;
  if (d && typeof d === 'object' && 'code' in d) {
    const c = (d as { code?: unknown }).code;
    return typeof c === 'string' ? c : null;
  }
  return null;
}

const MESSAGES: Record<ApiErrorKind, string> = {
  network: 'No internet connection. Please check your network and try again.',
  timeout: 'The request took too long. Please try again.',
  unauthorized: 'Your session has expired. Please log in again.',
  forbidden: "You don't have access to this.",
  notFound: "We couldn't find what you were looking for.",
  client: 'Something is wrong with the request.',
  server: 'Something went wrong on our side. Please try again later.',
  cancelled: 'The request was cancelled.',
  unknown: 'Something went wrong. Please try again.',
};

function serverMessage(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'message' in data) {
    const msg = (data as { message?: unknown }).message;
    return typeof msg === 'string' && msg.length > 0 ? msg : undefined;
  }
  return undefined;
}

export function toApiError(res: ApiResponse<unknown>): ApiError {
  let kind: ApiErrorKind;
  switch (res.problem) {
    case 'NETWORK_ERROR':
    case 'CONNECTION_ERROR':
      kind = 'network';
      break;
    case 'TIMEOUT_ERROR':
      kind = 'timeout';
      break;
    case 'CANCEL_ERROR':
      kind = 'cancelled';
      break;
    case 'SERVER_ERROR':
      kind = 'server';
      break;
    case 'CLIENT_ERROR':
      kind =
        res.status === 401
          ? 'unauthorized'
          : res.status === 403
          ? 'forbidden'
          : res.status === 404
          ? 'notFound'
          : 'client';
      break;
    default:
      kind = 'unknown';
  }
  // The IST API's messages are written for students ("The scoreboard opens
  // when the contest starts."): show them for 4xx answers other than 401.
  const useServer =
    kind === 'client' || kind === 'forbidden' || kind === 'notFound';
  const message = (useServer && serverMessage(res.data)) || MESSAGES[kind];
  return new ApiError(message, kind, res.status, res.data);
}

/** Use in thunks: rejectWithValue(getErrorMessage(e)) */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return MESSAGES.unknown;
}
