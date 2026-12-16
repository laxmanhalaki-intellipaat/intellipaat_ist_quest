import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';
import { KEYCHAIN_SERVICE } from '@config/constants';
import { coreApi } from '@services/api/quest';
import { storage } from '@services/storage/mmkv';
import { secureStorage } from '@services/storage/secureStorage';
import { logger } from '@utils/logger';

/**
 * The in-app WebView's own IST session (separate from the app's).
 *
 * The IST website keeps its login as a refresh token in localStorage
 * (`ist.refresh_token`) and restores it with POST /auth/refresh. Sharing the
 * app's refresh token would break the app (the token rotates on each use), so
 * the WebView gets a session of its own: a second /auth/login made right after
 * a password sign-in. Only that session's refresh token is kept, never the
 * password. The WebView reports each rotated token back (see WebPageScreen).
 */
const SERVICE = `${KEYCHAIN_SERVICE}.web`;

/** The key the IST website stores its refresh token under. */
export const WEB_TOKEN_KEY = 'ist.refresh_token';

/**
 * Set at logout: the next WebView opening first wipes what the last student
 * left in it (cookies, disk cache and website storage; see WebPageScreen).
 */
const WIPE_KEY = 'webview.wipe';

let current: string | null | undefined; // undefined: not read yet

async function write(token: string | null): Promise<void> {
  current = token;
  try {
    if (token && secureStorage.isPersisted()) {
      await Keychain.setGenericPassword('web', token, { service: SERVICE });
    } else {
      await Keychain.resetGenericPassword({ service: SERVICE });
    }
  } catch (e) {
    logger.warn('[webSession] could not save', e);
  }
}

export const webSession = {
  /**
   * Starts the WebView's session with the password the student just used.
   * Best effort and silent: without it the website just asks for a login.
   */
  async create(login: string, password: string): Promise<void> {
    try {
      const dto = await coreApi.login({
        login,
        password,
        device: Platform.OS === 'ios' ? 'ios' : 'android',
      });
      await write(dto.refresh_token);
    } catch (e) {
      logger.warn('[webSession] could not start the website session', e);
    }
  },

  /** The refresh token to hand to the website, or null. */
  async get(): Promise<string | null> {
    if (current !== undefined) return current;
    try {
      const r = await Keychain.getGenericPassword({ service: SERVICE });
      current = r ? r.password : null;
    } catch {
      current = null;
    }
    return current;
  },

  /** True until a WebView has wiped the last student's data (see end). */
  needsWipe: (): boolean => storage.getBoolean(WIPE_KEY) ?? false,
  wipeDone: (): void => {
    storage.remove(WIPE_KEY);
  },

  /** The website rotated (or dropped) its token: keep the latest. */
  save: (token: string | null) => write(token),

  /**
   * Logout: ends the website session on the server (best effort), forgets
   * its token, and marks the WebView's cookies, cache and storage to be wiped
   * on the next opening.
   */
  async end(): Promise<void> {
    const token = await webSession.get();
    await write(null);
    storage.set(WIPE_KEY, true);
    if (!token) return;
    try {
      await coreApi.logout(token);
    } catch (e) {
      logger.warn('[webSession] could not end the website session', e);
    }
  },
};
