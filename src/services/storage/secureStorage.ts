import * as Keychain from 'react-native-keychain';
import { KEYCHAIN_SERVICE } from '@config/constants';

export type AuthTokens = { accessToken: string; refreshToken: string };

// In-memory copy: avoids a Keychain read on every request, and holds the tokens
// of a session that must not survive an app restart ("Keep me logged in" off).
let current: AuthTokens | null = null;
let persistToDevice = true;

/** Tokens live in the Keychain / Keystore — never in redux-persist. */
export const secureStorage = {
  /**
   * @param options.persist false → memory only (gone on restart). When omitted,
   * keeps the current session's choice, so a token refresh doesn't change it.
   */
  async setTokens(
    tokens: AuthTokens,
    options?: { persist?: boolean },
  ): Promise<void> {
    if (options?.persist !== undefined) persistToDevice = options.persist;
    current = tokens;
    if (persistToDevice) {
      await Keychain.setGenericPassword('tokens', JSON.stringify(tokens), {
        service: KEYCHAIN_SERVICE,
      });
    } else {
      await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
    }
  },
  async getTokens(): Promise<AuthTokens | null> {
    if (current) return current;
    const result = await Keychain.getGenericPassword({
      service: KEYCHAIN_SERVICE,
    });
    if (!result) return null;
    try {
      current = JSON.parse(result.password) as AuthTokens;
      return current;
    } catch {
      return null;
    }
  },
  /** false when "Keep me logged in" was off (tokens live in memory only). */
  isPersisted: (): boolean => persistToDevice,
  async clearTokens(): Promise<void> {
    current = null;
    persistToDevice = true;
    await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
  },
};
