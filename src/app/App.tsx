import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Platform, StatusBar } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { AppGate } from '@features/appStatus';
import { setPageOpener, setPreviewer } from '@services/links/openLink';
import { persistor, store } from '@store';
import { useTheme } from '@theme';
import { initApp } from './bootstrap/initApp';
import { linking } from './navigation/linking';
import { navigationRef } from './navigation/navigationRef';
import { getNavigationTheme } from './navigation/navigationTheme';
import { RootNavigator } from './navigation/RootNavigator';
import { AppProviders } from './providers/AppProviders';

initApp(store);

// PDFs and images open in the in-app viewer (when the signed-in stack has it).
setPreviewer(req => {
  if (!navigationRef.isReady()) return false;
  if (!navigationRef.getRootState()?.routeNames.includes('DocumentViewer'))
    return false;
  navigationRef.navigate('DocumentViewer', req);
  return true;
});

// IST web and LMS pages open in the in-app WebView (signed-in stack only).
setPageOpener(req => {
  if (!navigationRef.isReady()) return false;
  if (!navigationRef.getRootState()?.routeNames.includes('WebPage'))
    return false;
  navigationRef.navigate('WebPage', req);
  return true;
});

/** Android launch screen (logo on white) stays up until the first screen has mounted. */
const hideSplash = () => {
  if (Platform.OS === 'android') BootSplash.hide({ fade: true });
};

/** Everything that needs the resolved theme lives below AppProviders. */
function AppShell() {
  const theme = useTheme();
  return (
    <>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      {/* force update / suggested update / maintenance over the whole app */}
      <AppGate>
        <NavigationContainer
          ref={navigationRef}
          linking={linking}
          theme={getNavigationTheme(theme)}
          onReady={hideSplash}
        >
          <RootNavigator />
        </NavigationContainer>
      </AppGate>
    </>
  );
}

export default function App() {
  return (
    <AppProviders store={store} persistor={persistor}>
      <AppShell />
    </AppProviders>
  );
}
