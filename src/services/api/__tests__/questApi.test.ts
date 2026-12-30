import { http, HttpResponse } from 'msw';
import { secureStorage } from '@services/storage/secureStorage';
import { server } from '@test/msw/server';
import { ApiError, errorCode } from '../errors';
import { configureAuthHandlers } from '../interceptors';
import { coreApi, pollUntil, questApi } from '../quest';
import { resetQuestMock } from '../quest/questMock';
import { refreshSession } from '../refreshSession';

beforeEach(async () => {
  resetQuestMock();
  await secureStorage.setTokens({ accessToken: 'a1', refreshToken: 'r1' });
});
afterEach(() => configureAuthHandlers(null));

it('sends the Bearer token and returns the DTO', async () => {
  let auth: string | null = null;
  server.use(
    http.get('*/wp-json/ist/v1/quest/access', ({ request }) => {
      auth = request.headers.get('Authorization');
      return HttpResponse.json({
        allowed: true,
        reason: null,
        message: null,
        staff: false,
      });
    }),
  );
  expect((await questApi.access()).allowed).toBe(true);
  expect(auth).toBe('Bearer a1');
});

it('passes context and booleans as query params', async () => {
  let url = '';
  server.use(
    http.get('*/wp-json/ist/v1/quest/problems', ({ request }) => {
      url = request.url;
      return HttpResponse.json({ items: [], total: 0, page: 1, per_page: 20 });
    }),
  );
  await questApi.problems({ bookmarked: true, difficulty: 'easy', search: '' });
  const q = new URL(url).searchParams;
  expect(q.get('bookmarked')).toBe('1');
  expect(q.get('difficulty')).toBe('easy');
  expect(q.has('search')).toBe(false);
});

it('throws an ApiError with the server code and message', async () => {
  const e = await questApi.scoreboard(3).catch(err => err);
  expect(e).toBeInstanceOf(ApiError);
  expect(errorCode(e)).toBe('qst_not_started');
  expect(e.message).toBe('The scoreboard opens when the contest starts.');
});

it('refreshes once on a 401 and retries with the new token', async () => {
  let calls = 0;
  server.use(
    http.get('*/wp-json/ist/v1/me', ({ request }) => {
      calls += 1;
      return request.headers.get('Authorization') === 'Bearer a2'
        ? HttpResponse.json({ user: { id: 16 } })
        : HttpResponse.json(
            {
              code: 'istc_token_expired',
              message: 'Expired',
              data: { status: 401 },
            },
            { status: 401 },
          );
    }),
  );
  configureAuthHandlers({
    refresh: async () => {
      await secureStorage.setTokens({ accessToken: 'a2', refreshToken: 'r2' });
      return 'a2';
    },
    onAuthFailure: jest.fn(),
  });
  const me = await coreApi.me();
  expect(me.user.id).toBe(16);
  expect(calls).toBe(2);
});

describe('when the session needs a refresh', () => {
  const wp = (status: number, code: string) =>
    HttpResponse.json({ code, message: code, data: { status } }, { status });
  const onAuthFailure = jest.fn();
  beforeEach(() => {
    onAuthFailure.mockClear();
    configureAuthHandlers({
      refresh: () => refreshSession([0, 0]),
      onAuthFailure,
    });
    server.use(
      http.get('*/wp-json/ist/v1/me', ({ request }) =>
        request.headers.get('Authorization') === 'Bearer a2'
          ? HttpResponse.json({ user: { id: 16 } })
          : wp(401, 'istc_token_expired'),
      ),
    );
  });
  const refreshAnswers = (...answers: (() => Response)[]) => {
    const sent: unknown[] = [];
    server.use(
      http.post('*/wp-json/ist/v1/auth/refresh', async ({ request }) => {
        sent.push(await request.json());
        return answers[Math.min(sent.length, answers.length) - 1]();
      }),
    );
    return sent;
  };
  const ok = () =>
    HttpResponse.json({ access_token: 'a2', refresh_token: 'r2' });

  it('waits and tries again on istc_refresh_rotated', async () => {
    const sent = refreshAnswers(() => wp(409, 'istc_refresh_rotated'), ok);
    expect((await coreApi.me()).user.id).toBe(16);
    expect(sent).toEqual([{ refresh_token: 'r1' }, { refresh_token: 'r1' }]);
    expect(await secureStorage.getTokens()).toMatchObject({
      accessToken: 'a2',
      refreshToken: 'r2',
    });
    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it.each([
    ['network', () => HttpResponse.error()],
    ['server', () => wp(500, 'internal_error')],
    ['server', () => wp(409, 'istc_refresh_rotated')],
  ] as const)(
    'a %s failure keeps the student signed in',
    async (kind, answer) => {
      refreshAnswers(answer);
      const e = await coreApi.me().catch(err => err);
      expect(e).toBeInstanceOf(ApiError);
      expect(e.kind).toBe(kind);
      expect(onAuthFailure).not.toHaveBeenCalled();
      expect((await secureStorage.getTokens())?.refreshToken).toBe('r1');
    },
  );

  it('signs out when the server refuses the refresh token', async () => {
    refreshAnswers(() => wp(401, 'istc_refresh_invalid'));
    const e = await coreApi.me().catch(err => err);
    expect(e.kind).toBe('unauthorized');
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });

  it('signs out when there is no refresh token', async () => {
    await secureStorage.setTokens({ accessToken: 'a1', refreshToken: '' });
    await coreApi.me().catch(() => null);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });
});

it('runs are queued, then polled until done', async () => {
  const queued = await questApi.run({
    problem_id: 3,
    runtime: 'python',
    code: 'print(input()[::-1])',
  });
  expect(queued.status).toBe('queued');
  const run = await pollUntil(
    () => questApi.runResult(queued.id),
    r => r.status === 'done' || r.status === 'error',
  );
  expect(run.status).toBe('done');
  expect(run.verdict).toBe('accepted');
});

it('a stale draft revision is a 409 qst_conflict', async () => {
  const draft = await questApi.draft({ problem_id: 4, runtime: 'python' });
  await questApi.saveDraft({
    problem_id: 4,
    runtime: 'python',
    code: 'x',
    revision: draft.revision,
  });
  const e = await questApi
    .saveDraft({
      problem_id: 4,
      runtime: 'python',
      code: 'y',
      revision: draft.revision,
    })
    .catch(err => err);
  expect(errorCode(e)).toBe('qst_conflict');
});
