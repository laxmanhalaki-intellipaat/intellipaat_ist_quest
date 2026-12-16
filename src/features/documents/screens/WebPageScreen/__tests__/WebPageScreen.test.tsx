import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { webSession } from '@services/webSession';
import { renderWithProviders } from '@test/renderWithProviders';
import { WebPageScreen } from '../WebPageScreen';

let mockParams: { url: string; title?: string };
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
  useFocusEffect: jest.fn(),
}));

const WEB = 'https://web.test.local/ist/quest/problems/two-sum';

beforeEach(async () => {
  mockGoBack.mockClear();
  mockParams = { url: WEB, title: 'Two Sum' };
  await webSession.save('web-refresh-1');
  webSession.wipeDone();
});
afterEach(() => jest.restoreAllMocks());

const webView = () => screen.findByTestId('webPage.web');

describe('WebPageScreen', () => {
  it('opens the page (cache kept) and hands the website its own session', async () => {
    await renderWithProviders(<WebPageScreen />);
    const web = await webView();
    expect(web.props.source).toEqual({ uri: WEB });
    expect(web.props.incognito).toBe(false);
    expect(web.props.cacheEnabled).toBe(true);
    const script: string = web.props.injectedJavaScriptBeforeContentLoaded;
    expect(script).toContain('if (false && ');
    expect(script).toContain('"web-refresh-1"');
    expect(script).toContain('"ist.refresh_token"');
    // the token is only given to the IST web app's own origin
    expect(script).toContain('"https://web.test.local"');
    expect(screen.getByText('Two Sum')).toBeTruthy();
  });

  it('keeps the token the website rotated to (only from the IST web app)', async () => {
    await renderWithProviders(<WebPageScreen />);
    const web = await webView();
    const message = (url: string, token: string | null) =>
      web.props.onMessage({
        nativeEvent: {
          url,
          data: JSON.stringify({ type: 'ist.session', token }),
        },
      });
    message('https://evil.test/page', 'stolen');
    await expect(webSession.get()).resolves.toBe('web-refresh-1');
    message(WEB, 'web-refresh-2');
    await expect(webSession.get()).resolves.toBe('web-refresh-2');
    message(WEB, null); // the website signed out
    await expect(webSession.get()).resolves.toBeNull();
  });

  it('IST pages stay in the app; other sites open in the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<WebPageScreen />);
    const web = await webView();
    const start = (url: string) =>
      web.props.onShouldStartLoadWithRequest({ url, isTopFrame: true });
    expect(start('https://web.test.local/ist/passport')).toBe(true);
    expect(start('https://lms.test.local/fees')).toBe(true);
    expect(start('https://github.com/ist')).toBe(false);
    expect(open).toHaveBeenCalledWith('https://github.com/ist');
  });

  it('close, and open in the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderWithProviders(<WebPageScreen />);
    await webView();
    await fireEvent.press(screen.getByTestId('webPage.browser'));
    expect(open).toHaveBeenCalledWith(WEB);
    await fireEvent.press(screen.getByTestId('webPage.close'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('after a logout: the next opening wipes storage and cache once', async () => {
    await webSession.end(); // logout marks the wipe
    await webSession.save('next-student-token');
    await renderWithProviders(<WebPageScreen />);
    const web = await webView();
    expect(web.props.cacheEnabled).toBe(false);
    expect(web.props.incognito).toBe(true);
    const script: string = web.props.injectedJavaScriptBeforeContentLoaded;
    expect(script).toContain('if (true && ');
    expect(script).toContain('localStorage.clear()');
    expect(script).toContain('"next-student-token"');
    await act(async () => {
      web.props.onLoadStart();
      web.props.onLoadEnd();
    });
    expect(webSession.needsWipe()).toBe(false);
  });
});
