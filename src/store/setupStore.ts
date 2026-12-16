import { configureStore, type StoreEnhancer } from '@reduxjs/toolkit';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  persistReducer,
} from 'redux-persist';
import { listenerMiddleware } from './listenerMiddleware';
import { rootPersistConfig } from './persistConfig';
import { rootReducer, type AppReducerState } from './rootReducer';

type SetupOptions = {
  preloadedState?: Partial<AppReducerState>;
  enhancers?: StoreEnhancer[];
};

export function setupStore({
  preloadedState,
  enhancers = [],
}: SetupOptions = {}) {
  const reducer = persistReducer(rootPersistConfig, rootReducer);
  return configureStore({
    reducer,
    // _persist is added by redux-persist at runtime; tests pass plain slice state.
    preloadedState: preloadedState as Parameters<typeof reducer>[0],
    middleware: getDefault =>
      getDefault({
        serializableCheck: {
          ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        },
      }).prepend(listenerMiddleware.middleware),
    enhancers: getDefault => getDefault().concat(enhancers),
  });
}
