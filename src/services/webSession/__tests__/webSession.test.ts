import { coreApi } from '@services/api/quest';
import type { AuthTokensDto } from '@services/api/quest/questDtos';
import { webSession } from '../webSession';

const tokens = (refresh: string) =>
  ({
    token_type: 'Bearer',
    access_token: 'web-access',
    expires_in: 900,
    refresh_token: refresh,
    refresh_expires_in: 86400,
  }) as unknown as AuthTokensDto;

beforeEach(async () => {
  await webSession.save(null);
  jest.clearAllMocks();
});
afterEach(() => jest.restoreAllMocks());

describe('webSession: the in-app WebView’s own IST session', () => {
  it('signs in a second session and keeps only its refresh token', async () => {
    const login = jest
      .spyOn(coreApi, 'login')
      .mockResolvedValue(tokens('web-refresh-1'));
    await webSession.create('student', 'secret1');
    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({ login: 'student', password: 'secret1' }),
    );
    await expect(webSession.get()).resolves.toBe('web-refresh-1');
  });

  it('a failed second sign-in is silent (the website just asks to log in)', async () => {
    jest.spyOn(coreApi, 'login').mockRejectedValue(new Error('down'));
    await expect(webSession.create('student', 'x')).resolves.toBeUndefined();
    await expect(webSession.get()).resolves.toBeNull();
  });

  it('keeps the token the website rotated to', async () => {
    await webSession.save('web-refresh-2');
    await expect(webSession.get()).resolves.toBe('web-refresh-2');
  });

  it('logout: ends the session on the server, forgets it, marks the wipe', async () => {
    const logout = jest
      .spyOn(coreApi, 'logout')
      .mockResolvedValue({ ok: true });
    await webSession.save('web-refresh-3');
    await webSession.end();
    expect(logout).toHaveBeenCalledWith('web-refresh-3');
    await expect(webSession.get()).resolves.toBeNull();
    // the next WebView opening wipes the website storage and cache
    expect(webSession.needsWipe()).toBe(true);
    webSession.wipeDone();
    expect(webSession.needsWipe()).toBe(false);
  });

  it('logout still forgets the session when the server call fails', async () => {
    jest.spyOn(coreApi, 'logout').mockRejectedValue(new Error('offline'));
    await webSession.save('web-refresh-4');
    await webSession.end();
    await expect(webSession.get()).resolves.toBeNull();
    expect(webSession.needsWipe()).toBe(true);
  });
});
