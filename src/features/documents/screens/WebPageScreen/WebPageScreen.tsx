import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ExternalLink, X } from 'lucide-react-native';
import { BackHandler, View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import type { WebViewProps } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
  WebViewProgressEvent,
} from 'react-native-webview/lib/WebViewTypes';
import { env } from '@config/env';
import { openExternal } from '@services/links/openLink';
import { WEB_TOKEN_KEY, webSession } from '@services/webSession';
import { makeStyles, sizes, useTheme } from '@theme';
import { Button, ErrorState, IconButton, Screen, Text } from '@ui';

type Params = { url: string; title?: string };

/** The methods used here (the package's class typing resolves its props to never). */
type WebViewHandle = { goBack: () => void; reload: () => void };
const WebView = RNWebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle> }
>;
type Route = RouteProp<Record<'WebPage', Params>, 'WebPage'>;

const originOf = (url: string) =>
  /^https?:\/\/[^/]+/i.exec(url)?.[0]?.toLowerCase() ?? null;

/** IST's own sites (the web app and the LMS): these stay in the WebView. */
const OWN_ORIGINS = new Set(
  [originOf(env.WEB_APP_URL), originOf(env.LMS_URL)].filter(
    (o): o is string => !!o,
  ),
);
/** Only the IST web app gets the website session token. */
const WEB_APP_ORIGIN = originOf(env.WEB_APP_URL);

/**
 * Runs before each page's own scripts.
 * - After a logout, the first page wipes the last student's website storage.
 * - On the IST web app it hands over the WebView's session (when it differs
 *   from what the page has) and reports every change the website makes to it,
 *   so the app keeps the latest (the token rotates on each refresh).
 */
function bootScript(token: string | null, wipe: boolean): string {
  return `(function () {
  try {
    var own = ${JSON.stringify([...OWN_ORIGINS])};
    var origin = location.origin.toLowerCase();
    if (own.indexOf(origin) < 0) return;
    if (${JSON.stringify(wipe)} && !window.sessionStorage.getItem('ist.app.wiped')) {
      window.localStorage.clear();
      window.sessionStorage.clear();
      window.sessionStorage.setItem('ist.app.wiped', '1');
    }
    if (origin !== ${JSON.stringify(WEB_APP_ORIGIN)}) return;
    var KEY = ${JSON.stringify(WEB_TOKEN_KEY)};
    var store = window.localStorage;
    var token = ${JSON.stringify(token)};
    if (token && store.getItem(KEY) !== token) store.setItem(KEY, token);
    var post = function (value) {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'ist.session', token: value })
      );
    };
    var set = Storage.prototype.setItem;
    var remove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (k, v) {
      set.apply(this, arguments);
      if (this === store && k === KEY) post(String(v));
    };
    Storage.prototype.removeItem = function (k) {
      remove.apply(this, arguments);
      if (this === store && k === KEY) post(null);
    };
  } catch (e) {}
})();
true;`;
}

/**
 * IST web pages inside the app (opened through openLink): signed in with the
 * WebView's own session when there is one; other sites open in the browser.
 * The WebView keeps its cache and cookies between openings (fast); the first
 * opening after a logout wipes cookies, cache and storage.
 */
export function WebPageScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { url, title } = useRoute<Route>().params;
  const web = useRef<WebViewHandle>(null);
  const [script, setScript] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState(title ?? '');
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [current, setCurrent] = useState(url);

  // after a logout: wipe the last student's data on this opening
  const wipe = useRef(webSession.needsWipe());

  useEffect(() => {
    let live = true;
    webSession
      .get()
      .then(t => live && setScript(bootScript(t, wipe.current)));
    return () => {
      live = false;
    };
  }, []);

  // Android back: a page back inside the WebView first, then close
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack) return false;
        web.current?.goBack();
        return true;
      });
      return () => sub.remove();
    }, [canGoBack]),
  );

  const onMessage = (e: WebViewMessageEvent) => {
    // only the IST web app may update the session
    if (originOf(e.nativeEvent.url) !== WEB_APP_ORIGIN) return;
    try {
      const msg = JSON.parse(e.nativeEvent.data) as {
        type?: string;
        token?: string | null;
      };
      if (msg.type === 'ist.session')
        webSession.save(typeof msg.token === 'string' ? msg.token : null);
    } catch {
      // not ours
    }
  };

  /** IST pages stay here; anything else (other sites, mail, tel) leaves the app. */
  const onShouldStart = (req: ShouldStartLoadRequest) => {
    // embedded frames (videos, widgets) load as the page wants
    if (req.isTopFrame === false) return true;
    if (req.url.startsWith('about:') || req.url.startsWith('blob:'))
      return true;
    const o = originOf(req.url);
    if (o && OWN_ORIGINS.has(o)) return true;
    openExternal(req.url);
    return false;
  };

  return (
    <Screen
      scroll={false}
      contentStyle={styles.screen}
      testID="webPage.screen"
      header={
        <View style={styles.header}>
          <IconButton
            icon={X}
            size={sizes.headerButton}
            onPress={navigation.goBack}
            accessibilityLabel="Close"
            testID="webPage.close"
          />
          <Text
            variant="cardTitle"
            numberOfLines={1}
            accessibilityRole="header"
            style={styles.title}
          >
            {pageTitle || 'IST'}
          </Text>
          <IconButton
            icon={ExternalLink}
            size={sizes.headerButton}
            onPress={() => openExternal(current)}
            accessibilityLabel="Open in browser"
            testID="webPage.browser"
          />
        </View>
      }
    >
      {loading ? (
        <View style={styles.track}>
          <View
            style={[
              styles.bar,
              {
                width: `${Math.max(progress, 0.08) * 100}%`,
                backgroundColor: colors.primary,
              },
            ]}
          />
        </View>
      ) : null}
      {failed ? (
        <View style={styles.center}>
          <ErrorState
            title="Couldn't open this page"
            message="Check your connection and try again."
            onRetry={() => {
              setFailed(false);
              web.current?.reload();
            }}
            testID="webPage.error"
          />
          <Button
            label="Open in browser"
            icon={ExternalLink}
            variant="outline"
            onPress={() => openExternal(current)}
            testID="webPage.errorBrowser"
          />
        </View>
      ) : null}
      {script !== null ? (
        <WebView
          ref={web}
          source={{ uri: url }}
          // first opening after a logout: private mode removes the last
          // student's cookies and disk cache (Android); the boot script
          // clears the website storage
          incognito={wipe.current}
          cacheEnabled={!wipe.current}
          injectedJavaScriptBeforeContentLoaded={script}
          onMessage={onMessage}
          onShouldStartLoadWithRequest={onShouldStart}
          onLoadStart={() => setLoading(true)}
          onLoadProgress={(e: WebViewProgressEvent) =>
            setProgress(e.nativeEvent.progress)
          }
          onLoadEnd={() => {
            setLoading(false);
            if (wipe.current) {
              wipe.current = false;
              webSession.wipeDone();
            }
          }}
          onError={() => setFailed(true)}
          onNavigationStateChange={(s: WebViewNavigation) => {
            setCanGoBack(s.canGoBack);
            setCurrent(s.url);
            if (s.title && !/^https?:/i.test(s.title)) setPageTitle(s.title);
          }}
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures
          style={[styles.web, failed && styles.hidden]}
          testID="webPage.web"
        />
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0, flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xs,
    paddingBottom: t.space.md,
  },
  title: { flex: 1, textAlign: 'center' },
  track: { height: 3, backgroundColor: t.colors.divider },
  bar: { height: 3 },
  web: { flex: 1, backgroundColor: t.colors.surface },
  hidden: { height: 0, flex: 0 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.lg,
    padding: t.space.xl,
  },
}));
