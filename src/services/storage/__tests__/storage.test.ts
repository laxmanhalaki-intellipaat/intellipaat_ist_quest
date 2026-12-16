import { reduxPersistStorage } from '../reduxPersistStorage';
import { secureStorage } from '../secureStorage';

describe('reduxPersistStorage (MMKV)', () => {
  it('sets, gets and removes', async () => {
    await reduxPersistStorage.setItem('k', 'v');
    expect(await reduxPersistStorage.getItem('k')).toBe('v');
    await reduxPersistStorage.removeItem('k');
    expect(await reduxPersistStorage.getItem('k')).toBeNull();
  });
});

describe('secureStorage (Keychain)', () => {
  it('stores and clears tokens', async () => {
    await secureStorage.setTokens({ accessToken: 'a', refreshToken: 'r' });
    expect(await secureStorage.getTokens()).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
    });
    await secureStorage.clearTokens();
    expect(await secureStorage.getTokens()).toBeNull();
  });
});
