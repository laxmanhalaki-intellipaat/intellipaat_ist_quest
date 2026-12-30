import type { MigrationManifest, PersistedState } from 'redux-persist';

type Persisted = NonNullable<PersistedState> & Record<string, unknown>;

/**
 * Bump `version` in persistConfig and add a step here whenever a persisted
 * slice changes shape. Each key migrates FROM version (key - 1) TO key.
 */
export const migrations: MigrationManifest = {
  1: (state: PersistedState) => state,
  /**
   * 14 Dec 2026, real Quest API: the cached Practice overview changed shape
   * (`picks`, `openQuestCount`, problem `tags`), and problem ids are now the
   * server's, so drop the demo-era Practice cache and bookmarks (the server
   * sends both) and the Code Lab drafts / progress keyed by demo ids. Keeps
   * the Practice filters and the last language picked.
   */
  2: (state: PersistedState) => {
    if (!state) return state;
    const s = state as Persisted;
    const practice = (s.practice ?? {}) as Record<string, unknown>;
    const codeLab = (s.codeLab ?? {}) as Record<string, unknown>;
    return {
      ...s,
      practice: {
        ...practice,
        status: 'idle',
        data: null,
        error: null,
        bookmarks: {},
      },
      codeLab: { ...codeLab, drafts: {}, progress: {} },
    } as PersistedState;
  },
  /**
   * 15 Dec 2026, assessments are taken on the server: attempts now carry the
   * server's `attemptId`. Drop the attempts kept on the phone before that.
   */
  3: (state: PersistedState) => {
    if (!state) return state;
    const s = state as Persisted;
    return { ...s, assessments: { attempts: {} } } as PersistedState;
  },
  /**
   * 15 Dec 2026, leaderboard privacy comes from ist-core /rewards/me/privacy:
   * the two local switches (alias on/off, hidden) are replaced by the
   * server's settings, loaded on the next visit.
   */
  4: (state: PersistedState) => {
    if (!state) return state;
    const s = state as Persisted;
    return { ...s, progress: { privacy: null } } as PersistedState;
  },
  /**
   * 30 Dec 2026, Practice filters: the skill is a learning path's id
   * (`skillId`, before: a skill name) and there is a sort order. Resets them.
   */
  5: (state: PersistedState) => {
    if (!state) return state;
    const s = state as Persisted;
    if (!s.practice) return state;
    return {
      ...s,
      practice: {
        ...(s.practice as Record<string, unknown>),
        filters: { query: '', difficulty: '', skillId: '', sort: '' },
      },
    } as PersistedState;
  },
};
