import type { StoreEnhancer } from '@reduxjs/toolkit';

/**
 * Dev-only Reactotron setup. Required lazily so it never connects during
 * Jest runs and is dead code in release builds.
 */
export let reactotronEnhancer: StoreEnhancer | undefined;

if (__DEV__ && typeof jest === 'undefined') {
  const Reactotron = require('reactotron-react-native').default;
  const { reactotronRedux } = require('reactotron-redux');
  const tron = Reactotron.configure({ name: 'Intellipaat IST' })
    .useReactNative()
    .use(reactotronRedux())
    .connect();
  reactotronEnhancer = tron.createEnhancer();
}
