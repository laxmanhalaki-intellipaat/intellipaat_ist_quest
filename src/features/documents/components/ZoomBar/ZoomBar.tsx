import React from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { IconButton, Text, Touchable } from '@ui';
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from '../../utils/zoom';

type Props = {
  zoom: number;
  onZoom: (zoom: number) => void;
  /** "Page 1 of 3" */
  pageLabel?: string;
};

/** Page 1 of 3   [−] 100% [+] ; tap the percentage to go back to 100 %. */
export function ZoomBar({ zoom, onZoom, pageLabel }: Props) {
  const styles = useStyles();
  const percent = `${Math.round(zoom * 100)}%`;
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {pageLabel ? (
          <Text variant="caption" color="textSecondary" testID="viewer.page">
            {pageLabel}
          </Text>
        ) : null}
      </View>
      <IconButton
        icon={ZoomOut}
        size={44}
        accessibilityLabel="Zoom out"
        disabled={zoom <= MIN_ZOOM + 0.005}
        onPress={() => onZoom(stepZoom(zoom, -1))}
        testID="viewer.zoomOut"
      />
      <Touchable
        onPress={() => onZoom(MIN_ZOOM)}
        accessibilityRole="button"
        accessibilityLabel={`Zoom ${percent}. Reset to 100%`}
        style={styles.percent}
        testID="viewer.zoomReset"
      >
        <Text variant="bodyStrong" align="center">
          {percent}
        </Text>
      </Touchable>
      <IconButton
        icon={ZoomIn}
        size={44}
        accessibilityLabel="Zoom in"
        disabled={zoom >= MAX_ZOOM - 0.005}
        onPress={() => onZoom(stepZoom(zoom, 1))}
        testID="viewer.zoomIn"
      />
      <View style={styles.side} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  side: { flex: 1 },
  percent: { minWidth: 64, height: 44, justifyContent: 'center' },
}));
