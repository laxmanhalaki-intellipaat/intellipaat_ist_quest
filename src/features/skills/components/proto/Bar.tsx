import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles } from '@theme';

type Props = {
  /** 0 – 1 */
  value: number;
  tone?: 'pu' | 'gr';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** `.bar`: 8 high, #EEF0F4 track, purple (or green `.bar.g`) fill. */
export function Bar({ value, tone = 'pu', style, testID }: Props) {
  const styles = useStyles();
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      testID={testID}
    >
      <View
        style={[
          styles.fill,
          tone === 'gr' && styles.green,
          { width: `${pct * 100}%` },
        ]}
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  track: {
    height: 8,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: t.colors.progressTrack,
  },
  fill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: t.colors.secondary,
  },
  green: { backgroundColor: t.colors.success },
}));
