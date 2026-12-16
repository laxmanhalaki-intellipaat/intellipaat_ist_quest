import { logout, sessionStarted } from '@features/auth';
import { themePreferenceChanged } from '@features/profile';
import { rootReducer } from '../rootReducer';

const user = {
  id: '1',
  name: 'Aarav Sharma',
  email: 'a@example.com',
  initials: 'AS',
};
const init = () => rootReducer(undefined, { type: '@@INIT' });

describe('rootReducer', () => {
  it('starts a session', () => {
    const state = rootReducer(undefined, sessionStarted(user));
    expect(state.auth).toMatchObject({ user, isLoggedIn: true });
  });

  it('resets user state on logout', () => {
    const loggedIn = rootReducer(undefined, sessionStarted(user));
    expect(rootReducer(loggedIn, logout())).toEqual(init());
  });

  it('keeps device preferences on logout', () => {
    let state = rootReducer(undefined, sessionStarted(user));
    state = rootReducer(state, themePreferenceChanged('dark'));
    const after = rootReducer(state, logout());
    expect(after.auth.isLoggedIn).toBe(false);
    expect(after.preferences.theme).toBe('dark');
  });
});

describe('persist migration 2 (real Quest API)', () => {
  it('drops the old Practice cache and demo-era Code Lab state, keeps filters', () => {
    const { migrations } = jest.requireActual('../migrations');
    const old = {
      _persist: { version: 1, rehydrated: false },
      practice: {
        status: 'succeeded',
        data: { problems: [], recommendations: [] },
        error: null,
        bookmarks: { '4': true },
        filters: { query: 'x', difficulty: '', skill: '' },
      },
      codeLab: { drafts: { '1:python': 'x' }, language: 'java', progress: {} },
    };
    const next = migrations[2](old);
    expect(next.practice).toMatchObject({
      status: 'idle',
      data: null,
      bookmarks: {},
      filters: { query: 'x', difficulty: '', skill: '' },
    });
    expect(next.codeLab).toEqual({
      drafts: {},
      language: 'java',
      progress: {},
    });
  });
});

describe('persist migration 3 (assessments on the server)', () => {
  it('drops attempts kept on the phone, keeps everything else', () => {
    const { migrations } = jest.requireActual('../migrations');
    const old = {
      _persist: { version: 2, rehydrated: false },
      assessments: { attempts: { a2: { startedAt: 1, endsAt: 2 } } },
      preferences: { theme: 'dark' },
    };
    const next = migrations[3](old);
    expect(next.assessments).toEqual({ attempts: {} });
    expect(next.preferences).toEqual({ theme: 'dark' });
  });
});

describe('persist migration 4 (leaderboard privacy from the server)', () => {
  it('drops the local alias / hide switches', () => {
    const { migrations } = jest.requireActual('../migrations');
    const old = {
      _persist: { version: 3, rehydrated: false },
      progress: { alias: true, hiddenFromBoards: true },
      preferences: { theme: 'dark' },
    };
    const next = migrations[4](old);
    expect(next.progress).toEqual({ privacy: null });
    expect(next.preferences).toEqual({ theme: 'dark' });
  });
});
