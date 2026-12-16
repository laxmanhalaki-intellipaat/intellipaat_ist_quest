import { persistStore } from 'redux-persist';
import { reactotronEnhancer } from '@services/devtools/reactotron';
import { setupStore } from './setupStore';

export const store = setupStore({
  enhancers: reactotronEnhancer ? [reactotronEnhancer] : [],
});
export const persistor = persistStore(store);

export { setupStore } from './setupStore';
export { useAppDispatch, useAppSelector } from './hooks';
export type { RootState, AppStore, AppDispatch, AppThunk } from './types';
