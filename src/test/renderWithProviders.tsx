import React, { type PropsWithChildren } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { render, type RenderOptions } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import type { AppStore, RootState } from '@store';
import { createTestStore } from './createTestStore';

type Options = Omit<RenderOptions, 'wrapper'> & {
  preloadedState?: Partial<RootState>;
  store?: AppStore;
  withNavigation?: boolean;
};

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

export async function renderWithProviders(
  ui: React.ReactElement,
  {
    preloadedState,
    store = createTestStore(preloadedState),
    withNavigation = true,
    ...options
  }: Options = {},
) {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <SafeAreaProvider initialMetrics={safeAreaMetrics}>
      <Provider store={store}>
        {withNavigation ? (
          <NavigationContainer>{children}</NavigationContainer>
        ) : (
          children
        )}
      </Provider>
    </SafeAreaProvider>
  );
  const result = await render(ui, { wrapper: Wrapper, ...options });
  return { store, ...result };
}
