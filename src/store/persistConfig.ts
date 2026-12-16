import { createMigrate, type PersistConfig } from 'redux-persist';
import { PERSIST_KEY } from '@config/constants';
import { reduxPersistStorage } from '@services/storage/reduxPersistStorage';
import { migrations } from './migrations';
import type { AppReducerState } from './rootReducer';

export const rootPersistConfig: PersistConfig<AppReducerState> = {
  key: PERSIST_KEY,
  version: 4,
  storage: reduxPersistStorage,
  // Only whitelisted slices are persisted (cache for offline first paint).
  // Add 'profile', 'home' as they are created. Never persist live session state.
  // codeLab: drafts per problem + language; practice: bookmarks (and last overview);
  // assessments: a running attempt (answers, flags, timer); progress: leaderboard privacy.
  whitelist: [
    'auth',
    'preferences',
    'codeLab',
    'practice',
    'assessments',
    'progress',
  ],
  migrate: createMigrate(migrations, { debug: false }),
};
