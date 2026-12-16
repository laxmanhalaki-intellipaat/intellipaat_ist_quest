import Config from 'react-native-config';

const isJest = typeof jest !== 'undefined';

/**
 * Static feature flags. Move to Firebase Remote Config when it is added.
 */
export const featureFlags = {
  /** Dark palette: dev builds only until design signs it off. */
  darkMode: __DEV__,
  /**
   * Serve fixture data (features/*\/__mocks__/*.mockApi.ts) instead of the
   * backend. Dev builds only; USE_MOCK_API=false in .env.development (rebuild)
   * turns it off. Jest uses MSW instead.
   */
  mockApi: __DEV__ && !isJest && Config.USE_MOCK_API !== 'false',
  /**
   * Code on the phone (editor, Run, Submit, drafts). Off: Code Lab is a
   * read-only problem view and students solve on the web app (product
   * decision, 14 Dec 2026). MOBILE_CODING=true in .env turns the editor back on.
   */
  mobileCoding: Config.MOBILE_CODING === 'true',
} as const;
