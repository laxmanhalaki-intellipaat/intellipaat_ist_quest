import { http, HttpResponse } from 'msw';
import { istFail, istRoute } from '@test/msw/ist';
import { server } from '@test/msw/server';
import { ApiError } from '../errors';
import {
  configureIstAuth,
  encodeForm,
  IstApiError,
  istPost,
} from '../ist/istClient';
import { parseForm, parseIstUrl } from '../ist/istMock';

const creds = { userId: '4630764', authKey: 'key-1' };

/** Resolves with the rejection; fails the test if the promise resolves. */
const failure = (p: Promise<unknown>) =>
  p.then(
    () => {
      throw new Error('expected the request to fail');
    },
    (e: unknown) => e as IstApiError,
  );

describe('istPost', () => {
  const onAuthFailure = jest.fn();

  beforeEach(() => {
    onAuthFailure.mockReset();
    configureIstAuth({ getCredentials: async () => creds, onAuthFailure });
  });

  it('posts form fields with user_id + auth_key and returns data', async () => {
    let seen: Record<string, string> = {};
    server.use(
      istRoute('ist_calendar', 'getCalendar', fields => {
        seen = fields;
        return { month: 11 };
      }),
    );
    await expect(
      istPost('ist_calendar', 'getCalendar', { month: 11, year: undefined }),
    ).resolves.toEqual({ month: 11 });
    expect(seen).toEqual({
      month: '11',
      user_id: '4630764',
      auth_key: 'key-1',
    });
  });

  it('sends the login token as a header only when asked (LMS course APIs)', async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.post('*/V1/:file', ({ request }) => {
        seen.push(request.headers.get('login_token'));
        return HttpResponse.json({
          status: '1',
          status_code: 200,
          message: 'ok',
          data: {},
        });
      }),
    );
    await istPost('ist_calendar', 'getCalendar');
    await istPost('my_course', 'getModuleDetail', {}, undefined, {
      loginTokenHeader: true,
    });
    expect(seen).toEqual([null, 'key-1']);
  });

  it.each([
    [400, 'client'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [503, 'server'],
  ] as const)(
    'status_code %s → %s with the server message',
    async (code, kind) => {
      server.use(
        istRoute('ist_learnpath', 'lpExercise', () =>
          istFail(code, 'Exercise is locked.', { error_code: 'LOCKED' }),
        ),
      );
      const err = await failure(istPost('ist_learnpath', 'lpExercise'));
      expect(err).toBeInstanceOf(IstApiError);
      expect(err).toMatchObject({
        kind,
        statusCode: code,
        code: 'LOCKED',
        message: 'Exercise is locked.',
      });
      expect(onAuthFailure).not.toHaveBeenCalled();
    },
  );

  it.each([
    [300, 'Auth mismatch'],
    [200, 'Invalid user.'],
  ])('status_code %s (%s) logs the user out', async (code, message) => {
    server.use(
      istRoute('ist_user', 'getProfile', () => istFail(code, message)),
    );
    const err = await failure(istPost('ist_user', 'getProfile'));
    expect(err.kind).toBe('unauthorized');
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });

  it('maps network-level failures through toApiError', async () => {
    server.use(http.post('*/V1/:file', () => HttpResponse.error()));
    const err = await failure(istPost('ist_user', 'getProfile'));
    expect(err).toBeInstanceOf(ApiError);
    expect(err.kind).toBe('network');
  });

  it('fails without credentials', async () => {
    configureIstAuth({ getCredentials: async () => null, onAuthFailure });
    const err = await failure(istPost('ist_user', 'getProfile'));
    expect(err.kind).toBe('unauthorized');
  });
});

describe('form helpers', () => {
  it('encodes and parses round-trip, JSON-encoding arrays and skipping nulls', () => {
    const body = encodeForm({
      answer: 'print("a & b = c")\n',
      files: [{ name: 'main.py' }],
      skip: null,
    });
    expect(parseForm(body)).toEqual({
      answer: 'print("a & b = c")\n',
      files: '[{"name":"main.py"}]',
    });
  });

  it('parses module and type from the URL', () => {
    expect(
      parseIstUrl('https://x/mobile_apis_v3/V1/ist_user.php?type=checkIstUser'),
    ).toEqual({ module: 'ist_user', type: 'checkIstUser' });
    expect(parseIstUrl('https://x/home/dashboard')).toBeNull();
  });
});
