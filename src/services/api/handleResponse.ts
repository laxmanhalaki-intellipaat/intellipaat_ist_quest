import type { ApiResponse } from 'apisauce';
import { toApiError } from './errors';

/** Unwraps a successful apisauce response or throws an ApiError. */
export function handleResponse<T>(res: ApiResponse<T>): T {
  if (res.ok && res.data !== undefined) return res.data;
  throw toApiError(res);
}
