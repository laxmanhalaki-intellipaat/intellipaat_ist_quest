import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';

/** Prototype `.lvdots`: 6 equal bars, gap 5, 8 high, radius 5; done = purple. */
export function LvDots({
  level,
  total = 6,
}: {
  level: number;
  total?: number;
}) {
  const styles = useStyles();
  return (
    <View style={styles.row} accessibilityLabel={`Level ${level} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.dot, i < level && styles.done]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: 5 },
  dot: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: t.colors.surfaceMuted,
  },
  done: { backgroundColor: t.colors.secondary },
}));
