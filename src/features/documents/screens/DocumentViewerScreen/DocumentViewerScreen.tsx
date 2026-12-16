import React, { useEffect, useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ExternalLink } from 'lucide-react-native';
import { ActivityIndicator, Image, ScrollView, View } from 'react-native';
import Pdf from 'react-native-pdf';
import { env } from '@config/env';
import {
  fileNameOf,
  openExternal,
  type PreviewKind,
} from '@services/links/openLink';
import { secureStorage } from '@services/storage/secureStorage';
import { makeStyles, useTheme } from '@theme';
import { Button, HeaderBar, IconButton, Screen, Text } from '@ui';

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
 * In-app viewer for PDFs and images (opened through openLink). If the file
 * can't be shown, it offers the browser instead.
 */
export function DocumentViewerScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { url, kind, title } = useRoute<Route>().params;
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState({ at: 1, of: 0 });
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
            : 'Open it in your browser instead.'}
        </Text>
        {!isData ? (
          <Button
            label="Open in browser"
            icon={ExternalLink}
            onPress={openInBrowser}
            testID="viewer.openBrowser"
          />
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
      <View style={styles.fill} testID="viewer.pdf">
        <Pdf
          source={{ uri: url, cache: true, headers }}
          trustAllCerts={false}
          onLoadComplete={pages => setPage({ at: 1, of: pages })}
          onPageChanged={(at, of) => setPage({ at, of })}
          onError={() => setFailed(true)}
          renderActivityIndicator={() => (
            <ActivityIndicator color={colors.primary} />
          )}
          style={styles.pdf}
        />
      </View>
    );
  } else {
    body = (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.imageWrap}
        maximumZoomScale={4}
        minimumZoomScale={1}
        centerContent
      >
        <Image
          source={{ uri: url, headers }}
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={styles.image}
          accessibilityLabel={title ?? fileNameOf(url)}
          testID="viewer.image"
        />
      </ScrollView>
    );
  }

  return (
    <Screen
      edges={['top', 'bottom']}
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
        kind === 'pdf' && page.of > 0 && !failed ? (
          <Text
            variant="caption"
            color="textSecondary"
            align="center"
            testID="viewer.page"
          >
            {`Page ${page.at} of ${page.of}`}
          </Text>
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
  fill: { flex: 1 },
  pdf: { flex: 1, backgroundColor: t.colors.background },
  imageWrap: { flexGrow: 1, justifyContent: 'center' },
  image: { width: '100%', aspectRatio: 0.75 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.md,
    padding: t.layout.screenPaddingX,
  },
}));
