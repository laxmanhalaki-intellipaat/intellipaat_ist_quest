import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';

type Props = { count: number; index: number; testID?: string };

/** ▬ • • — active page is an orange pill. */
export function PagingDots({ count, index, testID }: Props) {
  const styles = useStyles();
  if (count < 2) return null;
  return (
    <View
      style={styles.row}
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Page ${index + 1} of ${count}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i === index && styles.active]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: t.space.xs,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: t.colors.borderStrong,
  },
  active: { width: 18, backgroundColor: t.colors.primary },
}));
