import type { ApiResponse } from 'apisauce';
import { ApiError, getErrorMessage, toApiError } from '../errors';
import { handleResponse } from '../handleResponse';

const res = (partial: Partial<ApiResponse<unknown>>) =>
  ({
    ok: false,
    problem: null,
    originalError: null,
    ...partial,
  } as ApiResponse<unknown>);

describe('toApiError', () => {
  it.each([
    ['NETWORK_ERROR', undefined, 'network'],
    ['TIMEOUT_ERROR', undefined, 'timeout'],
    ['SERVER_ERROR', 500, 'server'],
    ['CLIENT_ERROR', 401, 'unauthorized'],
    ['CLIENT_ERROR', 403, 'forbidden'],
    ['CLIENT_ERROR', 404, 'notFound'],
    ['CLIENT_ERROR', 422, 'client'],
  ] as const)('%s %s → %s', (problem, status, kind) => {
    expect(toApiError(res({ problem, status })).kind).toBe(kind);
  });

  it('uses the server message for generic client errors', () => {
    const err = toApiError(
      res({
        problem: 'CLIENT_ERROR',
        status: 422,
        data: { message: 'Invalid OTP' },
      }),
    );
    expect(err.message).toBe('Invalid OTP');
  });
});

describe('handleResponse', () => {
  it('returns data on success', () => {
    expect(
      handleResponse(
        res({ ok: true, data: { a: 1 } }) as ApiResponse<{ a: number }>,
      ),
    ).toEqual({ a: 1 });
  });
  it('throws ApiError on failure', () => {
    expect(() =>
      handleResponse(res({ problem: 'SERVER_ERROR', status: 500 })),
    ).toThrow(ApiError);
  });
});

describe('getErrorMessage', () => {
  it('handles unknown values', () => {
    expect(getErrorMessage('boom')).toMatch(/Something went wrong/);
    expect(getErrorMessage(new Error('x'))).toBe('x');
  });
});
