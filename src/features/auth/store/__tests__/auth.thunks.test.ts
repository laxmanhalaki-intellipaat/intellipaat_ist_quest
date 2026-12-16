import { ApiError } from '@services/api';
import { secureStorage } from '@services/storage/secureStorage';
import { createTestStore } from '@test/createTestStore';
import {
  DEMO_PASSWORD,
  DEMO_SSO_TOKEN,
  DEMO_USERNAME,
  INELIGIBLE_SSO_TOKEN,
  resetAuthFixtures,
} from '../../__mocks__/auth.fixtures';
import { selectAccessBlocked, selectStartAt } from '../auth.selectors';
import {
  exchangeSsoToken,
  finishSso,
  login,
  signOut,
  ssoErrorMessage,
} from '../auth.thunks';

beforeEach(async () => {
  resetAuthFixtures();
  await secureStorage.clearTokens();
});

describe('login (ist-core /auth/login)', () => {
  it('signs in with the LMS username and saves the token', async () => {
    const store = createTestStore();
    const result = await store.dispatch(
      login({
        username: ` ${DEMO_USERNAME.toUpperCase()} `,
        password: DEMO_PASSWORD,
      }),
    );
    expect(login.fulfilled.match(result)).toBe(true);
    const { auth } = store.getState();
    expect(auth.isLoggedIn).toBe(true);
    expect(auth.access).toBe('active');
    // the user from POST /auth/login (recorded sample)
    expect(auth.user?.name).toBe('Test Student');
    expect(await secureStorage.getTokens()).toEqual({
      accessToken: 'sample-access-token',
      refreshToken: 'sample-refresh-token',
    });
  });

  it('rejects a wrong password with the server message as a credentials failure', async () => {
    const store = createTestStore();
    const result = await store.dispatch(
      login({ username: DEMO_USERNAME, password: 'nope' }),
    );
    expect(login.rejected.match(result)).toBe(true);
    if (login.rejected.match(result)) {
      expect(result.payload).toBe('Wrong username/email or password.');
      expect(result.meta.reason).toBe('credentials');
    }
    expect(store.getState().auth.isLoggedIn).toBe(false);
  });
});

describe('LMS link sign-in (SSO)', () => {
  it('exchanges the token, then signs in with the chosen start', async () => {
    const store = createTestStore();
    const ex = await store.dispatch(exchangeSsoToken(DEMO_SSO_TOKEN));
    expect(exchangeSsoToken.fulfilled.match(ex)).toBe(true);
    // not signed in until the student chooses how to start
    expect(store.getState().auth.isLoggedIn).toBe(false);
    if (!exchangeSsoToken.fulfilled.match(ex)) return;
    // class · semester · college from GET /me; 4 skill targets in /quest/mastery
    expect(ex.payload.access.classLabel).toBe(
      'CSE-A · Year 1 · Test Campus Pune',
    );
    expect(ex.payload.access.goalCount).toBe(4);

    await store.dispatch(finishSso({ ...ex.payload, startAt: 'diagnostic' }));
    expect(store.getState().auth.isLoggedIn).toBe(true);
    expect(selectStartAt(store.getState())).toBe('diagnostic');
  });

  it('a token works only once', async () => {
    const store = createTestStore();
    await store.dispatch(exchangeSsoToken(DEMO_SSO_TOKEN));
    const again = await store.dispatch(exchangeSsoToken(DEMO_SSO_TOKEN));
    expect(exchangeSsoToken.rejected.match(again)).toBe(true);
    if (exchangeSsoToken.rejected.match(again)) {
      expect(again.payload).toMatch(/^This sign-in link was already used\./);
    }
  });

  it('explains each SSO error code', () => {
    const err = (code: string, status: number) =>
      new ApiError('x', status >= 500 ? 'server' : 'unauthorized', status, {
        code,
        message: 'x',
        data: { status },
      });
    expect(ssoErrorMessage(err('istc_sso_expired', 401))).toMatch(
      /^This sign-in link has expired\./,
    );
    expect(ssoErrorMessage(err('istc_sso_no_account', 403))).toMatch(
      /couldn't find your IST Quest account/,
    );
    expect(ssoErrorMessage(err('istc_sso_off', 503))).toMatch(
      /isn't turned on yet/,
    );
    expect(ssoErrorMessage(new ApiError('offline', 'network'))).toBe('offline');
  });

  it('a student whose class has no Quest is blocked', async () => {
    const store = createTestStore();
    const ex = await store.dispatch(exchangeSsoToken(INELIGIBLE_SSO_TOKEN));
    if (!exchangeSsoToken.fulfilled.match(ex))
      throw new Error('expected success');
    await store.dispatch(finishSso(ex.payload));
    expect(store.getState().auth.access).toBe('ineligible');
    expect(selectAccessBlocked(store.getState())).toBe(true);
  });
});

it('signOut clears the session and tokens', async () => {
  const store = createTestStore();
  await store.dispatch(
    login({ username: DEMO_USERNAME, password: DEMO_PASSWORD }),
  );
  await store.dispatch(signOut());
  expect(store.getState().auth.isLoggedIn).toBe(false);
  expect(await secureStorage.getTokens()).toBeNull();
});
