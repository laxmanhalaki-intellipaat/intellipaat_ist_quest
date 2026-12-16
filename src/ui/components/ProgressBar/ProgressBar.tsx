import React from 'react';
import { View, type DimensionValue } from 'react-native';
import { makeStyles, sizes, useTheme } from '@theme';

export type ProgressTone =
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'primary'
  | 'secondary';

type Props = {
  /** 0 – 1 (clamped) */
  value: number;
  tone?: ProgressTone;
  width?: DimensionValue;
  height?: number;
  accessibilityLabel?: string;
  testID?: string;
};

export function ProgressBar({
  value,
  tone = 'primary',
  width = sizes.progressWidth,
  height = sizes.progressHeight,
  accessibilityLabel,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const pct = Math.round(clamped * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={[styles.track, { width, height, borderRadius: height / 2 }]}
      testID={testID}
    >
      <View
        testID={testID ? `${testID}.fill` : undefined}
        style={[
          styles.fill,
          {
            width: `${pct}%`,
            borderRadius: height / 2,
            backgroundColor: colors[tone],
          },
        ]}
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  track: { backgroundColor: t.colors.progressTrack, overflow: 'hidden' },
  fill: { height: '100%' },
}));
