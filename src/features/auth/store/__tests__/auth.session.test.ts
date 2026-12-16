import * as Keychain from 'react-native-keychain';
import { KEYCHAIN_SERVICE } from '@config/constants';
import { secureStorage } from '@services/storage/secureStorage';

describe('secureStorage session-only tokens', () => {
  afterEach(() => secureStorage.clearTokens());
  const tokens = { accessToken: 'a', refreshToken: 'r' };

  it('keeps tokens in memory only when persist is false', async () => {
    await secureStorage.setTokens(tokens, { persist: false });
    expect(await secureStorage.getTokens()).toEqual(tokens);
    expect(
      await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE }),
    ).toBe(false);
  });

  it('a refresh keeps the session-only choice', async () => {
    await secureStorage.setTokens(tokens, { persist: false });
    await secureStorage.setTokens({ accessToken: 'a2', refreshToken: 'r2' });
    expect(
      await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE }),
    ).toBe(false);
    expect((await secureStorage.getTokens())?.accessToken).toBe('a2');
  });

  it('writes to the Keychain by default', async () => {
    await secureStorage.setTokens(tokens);
    expect(
      await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE }),
    ).toMatchObject({ password: JSON.stringify(tokens) });
  });
});
