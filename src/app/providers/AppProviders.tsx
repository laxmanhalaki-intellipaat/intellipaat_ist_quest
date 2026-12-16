import React, { type PropsWithChildren } from 'react';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import type { Persistor } from 'redux-persist';
import { PersistGate } from 'redux-persist/integration/react';
import type { AppStore } from '@store';
import { ToastHost } from '@ui';
import { ThemeProvider } from './ThemeProvider';

type Props = PropsWithChildren<{ store: AppStore; persistor: Persistor }>;

export function AppProviders({ store, persistor, children }: Props) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Provider store={store}>
          {/* PersistGate first, so the saved theme preference is known before the first paint */}
          <PersistGate loading={null} persistor={persistor}>
            <ThemeProvider>
              <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
              <ToastHost />
            </ThemeProvider>
          </PersistGate>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
