import React, { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ActivityIndicator } from 'react-native';
import Pdf from 'react-native-pdf';
import { makeStyles, useTheme } from '@theme';
import { clamp, MAX_ZOOM, MIN_ZOOM, type ZoomHandle } from '../../utils/zoom';

type Props = {
  ref?: Ref<ZoomHandle>;
  url: string;
  headers?: Record<string, string>;
  onZoomChange: (zoom: number) => void;
  onPageChange: (page: number, pages: number) => void;
  onError: () => void;
};

/** A PDF; pinch, double tap and scrolling are the native viewer's own. */
export function ZoomablePdf({
  ref,
  url,
  headers,
  onZoomChange,
  onPageChange,
  onError,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const page = useRef(1);
  const [view, setView] = useState({ scale: 1, page: 1 });

  useImperativeHandle(ref, () => ({
    zoomTo: zoom => {
      const to = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
      setView(v => ({
        // After a pinch the native zoom differs from the last prop. The same
        // prop again would do nothing, so change it by an amount nobody sees.
        scale: v.scale === to ? to + (to < MAX_ZOOM ? 0.001 : -0.001) : to,
        // Android opens the file again on a new zoom: stay on this page
        page: page.current,
      }));
      onZoomChange(to);
    },
  }));

  return (
    <Pdf
      source={{ uri: url, cache: true, headers }}
      trustAllCerts={false}
      scale={view.scale}
      page={view.page}
      minScale={MIN_ZOOM}
      maxScale={MAX_ZOOM}
      onLoadComplete={pages => onPageChange(page.current, pages)}
      onPageChanged={(at, of) => {
        page.current = at;
        onPageChange(at, of);
      }}
      onScaleChanged={onZoomChange}
      onError={onError}
      renderActivityIndicator={() => (
        <ActivityIndicator color={colors.onPrimary} />
      )}
      style={styles.pdf}
    />
  );
}

const useStyles = makeStyles(t => ({
  pdf: { flex: 1, backgroundColor: t.colors.backdrop },
}));
