import React, { useEffect, useRef, useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ExternalLink, RotateCw } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { env } from '@config/env';
import {
  fileNameOf,
  openExternal,
  type PreviewKind,
} from '@services/links/openLink';
import { secureStorage } from '@services/storage/secureStorage';
import { makeStyles, useTheme } from '@theme';
import { Button, HeaderBar, IconButton, Screen, Text } from '@ui';
import { ZoomableImage } from '../../components/ZoomableImage';
import { ZoomablePdf } from '../../components/ZoomablePdf';
import { ZoomBar } from '../../components/ZoomBar';
import type { ZoomHandle } from '../../utils/zoom';

type Params = { url: string; kind: PreviewKind; title?: string };
type Route = RouteProp<Record<'DocumentViewer', Params>, 'DocumentViewer'>;

const origin = (url: string) => /^https?:\/\/[^/]+/i.exec(url)?.[0] ?? null;

/**
 * Sends the student's token only to the IST API's own host (private files
 * such as Passport evidence); never to other sites.
 */
async function headersFor(url: string): Promise<Record<string, string>> {
  const api = origin(env.API_URL);
  if (!api || origin(url) !== api) return {};
  const tokens = await secureStorage.getTokens().catch(() => null);
  return tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {};
}

/**
 * The app's one viewer for PDFs and images, with zoom. Open files with
 * openLink(url, { title, mime }) from any feature; don't navigate here directly.
 * If a file can't be shown, it offers another try or the browser.
 */
export function DocumentViewerScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { url, kind, title } = useRoute<Route>().params;
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState({ at: 1, of: 0 });
  const [zoom, setZoom] = useState(1);
  const [ready, setReady] = useState(false);
  const viewer = useRef<ZoomHandle>(null);
  const isData = url.startsWith('data:');

  useEffect(() => {
    let live = true;
    headersFor(url).then(h => live && setHeaders(h));
    return () => {
      live = false;
    };
  }, [url]);

  const openInBrowser = async () => {
    if (await openExternal(url)) navigation.goBack();
  };

  const tryAgain = () => {
    setZoom(1);
    setReady(false);
    setFailed(false);
  };

  let body;
  if (failed) {
    body = (
      <View style={styles.center} testID="viewer.failed">
        <Text variant="headline" align="center">
          Couldn't show this file here
        </Text>
        <Text variant="body" color="textSecondary" align="center">
          {isData
            ? 'The file may be damaged.'
            : 'Check your connection and try again, or open it in your browser.'}
        </Text>
        {!isData ? (
          <>
            <Button
              label="Try again"
              icon={RotateCw}
              onPress={tryAgain}
              testID="viewer.retry"
            />
            <Button
              label="Open in browser"
              icon={ExternalLink}
              variant="outline"
              onPress={openInBrowser}
              testID="viewer.openBrowser"
            />
          </>
        ) : null}
      </View>
    );
  } else if (!headers) {
    body = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  } else if (kind === 'pdf') {
    body = (
      <View style={styles.area} testID="viewer.pdf">
        <ZoomablePdf
          ref={viewer}
          url={url}
          headers={headers}
          onZoomChange={setZoom}
          onPageChange={(at, of) => {
            setPage({ at, of });
            setReady(true);
          }}
          onError={() => setFailed(true)}
        />
      </View>
    );
  } else {
    body = (
      <View style={styles.area}>
        <ZoomableImage
          ref={viewer}
          url={url}
          headers={headers}
          accessibilityLabel={title ?? fileNameOf(url)}
          onZoomChange={setZoom}
          onLoad={() => setReady(true)}
          onError={() => setFailed(true)}
          testID="viewer.image"
        />
        {!ready ? (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator color={colors.onPrimary} />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <Screen
      // the zoom bar adds the bottom inset itself
      edges={ready && !failed ? ['top'] : ['top', 'bottom']}
      scroll={false}
      contentStyle={styles.screen}
      header={
        <HeaderBar
          title={title ?? fileNameOf(url)}
          onBack={navigation.goBack}
          right={
            !isData ? (
              <IconButton
                icon={ExternalLink}
                accessibilityLabel="Open in browser"
                onPress={openInBrowser}
                size={36}
                testID="viewer.browser"
              />
            ) : undefined
          }
          testID="viewer.header"
        />
      }
      footer={
        ready && !failed ? (
          <ZoomBar
            zoom={zoom}
            onZoom={to => viewer.current?.zoomTo(to)}
            pageLabel={
              kind === 'pdf' && page.of > 0
                ? `Page ${page.at} of ${page.of}`
                : undefined
            }
          />
        ) : undefined
      }
      testID="viewer.screen"
    >
      {body}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  // dark, so a pale file doesn't look like part of the app
  area: { flex: 1, backgroundColor: t.colors.backdrop },
  loading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.md,
    padding: t.layout.screenPaddingX,
  },
}));
