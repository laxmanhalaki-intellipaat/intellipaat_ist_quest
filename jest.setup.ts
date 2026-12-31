import { configureIstAuth } from '@services/api';
import { server } from '@test/msw/server';

/** Credentials sent as user_id / auth_key to the IST APIs (MSW fixtures). */
const TEST_IST_CREDENTIALS = { userId: '4630764', authKey: 'test-auth-key' };
configureIstAuth({
  getCredentials: async () => TEST_IST_CREDENTIALS,
  onAuthFailure: () => {},
});

// Reanimated 4 / worklets need a native runtime: their official mocks run
// animations straight to the end value.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-bootsplash', () => ({
  __esModule: true,
  default: {
    hide: jest.fn(() => Promise.resolve()),
    isVisible: jest.fn(() => false),
    useHideAnimation: jest.fn(() => ({ container: {}, logo: {}, brand: {} })),
  },
}));
// Nitro native module: not available in Jest
jest.mock('react-native-nitro-device-info/compat', () => {
  const info = {
    getVersion: jest.fn(() => '1.0.0'),
    getBuildNumber: jest.fn(() => '1'),
    getSystemVersion: jest.fn(() => '18.0'),
  };
  return { __esModule: true, default: info, ...info };
});
jest.mock('@react-native-clipboard/clipboard', () =>
  require('@react-native-clipboard/clipboard/jest/clipboard-mock'),
);

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// react-native-pdf is native: a View that reports 3 pages, or fails when the
// URL contains "broken" (keeps the props so tests can read source / headers).
jest.mock('react-native-pdf', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  function MockPdf(props: {
    source: { uri: string };
    onLoadComplete?: (pages: number) => void;
    onError?: (e: unknown) => void;
  }) {
    ReactActual.useEffect(() => {
      if (props.source.uri.includes('broken')) props.onError?.(new Error('x'));
      else props.onLoadComplete?.(3);
    }, []);
    return ReactActual.createElement(View, { ...props, testID: 'pdf.mock' });
  }
  return { __esModule: true, default: MockPdf };
});
jest.mock('react-native-blob-util', () => ({}));

// react-native-webview is native: a View that keeps its props (tests read the
// injected script and call onMessage / onNavigationStateChange themselves).
jest.mock('react-native-webview', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  const MockWebView = ReactActual.forwardRef(
    (props: Record<string, unknown>, ref: unknown) => {
      ReactActual.useImperativeHandle(ref, () => ({
        goBack: jest.fn(),
        reload: jest.fn(),
      }));
      return ReactActual.createElement(View, props);
    },
  );
  return { __esModule: true, WebView: MockWebView, default: MockWebView };
});
