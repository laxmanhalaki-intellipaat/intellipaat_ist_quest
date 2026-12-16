import { createAsyncThunk } from '@reduxjs/toolkit';
import { ApiError, errorCode, getErrorMessage } from '@services/api';
import { secureStorage } from '@services/storage/secureStorage';
import { webSession } from '@services/webSession';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import type { AppDispatch, RootState } from '@store/types';
import { logger } from '@utils/logger';
import { authApi } from '../api/auth.api';
import type { Session } from '../api/auth.mappers';
import type { AccessSummary, StartChoice } from '../models/auth.types';
import { accessChanged, loginSucceeded, logout } from './auth.slice';

export type LoginArgs = { username: string; password: string };

/**
 * Why a sign-in failed, so the screen can pick the message:
 * credentials: wrong username / password (or the server refused them) ·
 * connection: no network, timeout or the server isn't responding (worth a Retry).
 */
export type LoginFailure = 'credentials' | 'connection';

function failureOf(e: unknown): LoginFailure {
  if (!(e instanceof ApiError)) return 'connection';
  return e.kind === 'unauthorized' ||
    e.kind === 'forbidden' ||
    e.kind === 'client' ||
    e.kind === 'notFound'
    ? 'credentials'
    : 'connection';
}

function loginErrorMessage(e: unknown): string {
  // A 401 here means bad credentials, not an expired session.
  if (e instanceof ApiError && e.kind === 'unauthorized') {
    const data = e.data as { message?: unknown } | undefined;
    return typeof data?.message === 'string'
      ? data.message
      : e.message || 'Incorrect username or password.';
  }
  return getErrorMessage(e);
}

const createLoginThunk = createAsyncThunk.withTypes<{
  state: RootState;
  dispatch: AppDispatch;
  rejectValue: string;
  rejectedMeta: { reason: LoginFailure };
}>();

/** Saves the session and opens the app (or AccessBlocked). */
async function startSession(
  dispatch: AppDispatch,
  session: Session,
  access: AccessSummary,
  startAt?: StartChoice,
) {
  await secureStorage.setTokens(session.tokens, { persist: true });
  dispatch(
    loginSucceeded({
      user: session.user,
      access: access.status,
      accessMessage: access.message,
      startAt,
    }),
  );
}

/** Sign in with the LMS username / email and password. */
export const login = createLoginThunk(
  'auth/login',
  async ({ username, password }: LoginArgs, { dispatch, rejectWithValue }) => {
    try {
      const name = username.trim().toLowerCase();
      const session = await authApi.login(name, password);
      const access = await authApi.access(session);
      await startSession(dispatch, session, access);
      // the in-app WebView's own website session (background, best effort)
      if (access.status === 'active') webSession.create(name, password);
      return session.user;
    } catch (e) {
      return rejectWithValue(loginErrorMessage(e), { reason: failureOf(e) });
    }
  },
);

/** A password-route failure: the server code (istc_…) picks the field, the message is shown. */
export type PasswordFailure = { code: string | null; message: string };

const createPasswordThunk = createAsyncThunk.withTypes<{
  state: RootState;
  dispatch: AppDispatch;
  rejectValue: PasswordFailure;
}>();

/** Forgot password, step 2: the emailed code + a new password signs the student in. */
export const resetPassword = createPasswordThunk(
  'auth/resetPassword',
  async (
    args: { login: string; code: string; newPassword: string },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const name = args.login.trim().toLowerCase();
      const session = await authApi.resetPassword(
        name,
        args.code.trim(),
        args.newPassword,
      );
      const access = await authApi.access(session);
      await startSession(dispatch, session, access);
      if (access.status === 'active')
        webSession.create(name, args.newPassword);
      return session.user;
    } catch (e) {
      return rejectWithValue({ code: errorCode(e), message: getErrorMessage(e) });
    }
  },
);

const FROM_LMS_AGAIN =
  'Open IST Quest from your LMS again, or sign in with your LMS username and password.';
const PASSWORD_INSTEAD = 'Sign in with your LMS username and password.';

/** POST /auth/sso errors (istc_sso_*) → what the welcome screen says. */
export function ssoErrorMessage(e: unknown): string {
  if (!(e instanceof ApiError) || e.kind === 'network' || e.kind === 'timeout')
    return getErrorMessage(e);
  switch (errorCode(e)) {
    case 'istc_sso_used':
      return `This sign-in link was already used. ${FROM_LMS_AGAIN}`;
    case 'istc_sso_expired':
      return `This sign-in link has expired. ${FROM_LMS_AGAIN}`;
    case 'istc_sso_no_account':
      return `We couldn't find your IST Quest account. ${PASSWORD_INSTEAD}`;
    case 'istc_sso_off':
      return `Opening IST Quest from the LMS isn't turned on yet. ${PASSWORD_INSTEAD}`;
    default:
      return `This sign-in link has expired or was already used. ${FROM_LMS_AGAIN}`;
  }
}

/**
 * Step 1 of the LMS link sign-in: exchange the token and check access. The
 * session is held by the welcome screen until the student picks how to start
 * (finishSso), so the screen stays up for that choice.
 */
export const exchangeSsoToken = createLoginThunk(
  'auth/exchangeSsoToken',
  async (token: string, { rejectWithValue }) => {
    try {
      const session = await authApi.ssoExchange(token);
      const access = await authApi.access(session);
      return { session, access };
    } catch (e) {
      return rejectWithValue(ssoErrorMessage(e), { reason: failureOf(e) });
    }
  },
);

/** Step 2: the student chose how to start (or access is blocked → no choice). */
export const finishSso = createAppAsyncThunk(
  'auth/finishSso',
  async (
    args: { session: Session; access: AccessSummary; startAt?: StartChoice },
    { dispatch },
  ) => {
    await startSession(dispatch, args.session, args.access, args.startAt);
  },
);

/** AccessBlocked → "Check again". */
export const refreshAccess = createAppAsyncThunk(
  'auth/refreshAccess',
  async (_: void, { dispatch, getState, rejectWithValue }) => {
    const user = getState().auth.user;
    const tokens = await secureStorage.getTokens();
    if (!user || !tokens) return rejectWithValue('Please sign in again.');
    try {
      const access = await authApi.access({ user, tokens });
      dispatch(
        accessChanged({ access: access.status, message: access.message }),
      );
      return access.status;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
);

/** How long Log out waits for the server before clearing the device anyway. */
export const LOGOUT_TIMEOUT_MS = 5000;

/**
 * Account menu → Logout: tells the server (revokes the refresh token), then
 * clears the device (store reset + tokens). The device is always cleared —
 * offline, server error or a slow reply (LOGOUT_TIMEOUT_MS) don't block it.
 */
export const signOut = createAppAsyncThunk(
  'auth/signOut',
  async (_: void, { dispatch }) => {
    try {
      await Promise.race([
        authApi.logout(),
        new Promise<void>(resolve => setTimeout(resolve, LOGOUT_TIMEOUT_MS)),
      ]);
    } catch (e) {
      logger.warn('[auth] logout API failed; clearing the device anyway', e);
    }
    dispatch(logout());
  },
);
