import { setupStore, type RootState } from '@store';

export const createTestStore = (preloadedState?: Partial<RootState>) =>
  setupStore({ preloadedState });
