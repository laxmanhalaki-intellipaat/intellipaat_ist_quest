import { http, HttpResponse } from 'msw';
import { secureStorage } from '@services/storage/secureStorage';
import { server } from '@test/msw/server';
import { ApiError, errorCode } from '../errors';
import { configureAuthHandlers } from '../interceptors';
import { coreApi, pollUntil, questApi } from '../quest';
import { resetQuestMock } from '../quest/questMock';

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
