import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';

type Props = {
  /** verified level, 0 = not started */
  level: number;
  /** semester goal; levels above `level` up to it show as goal dots */
  goal?: number;
  total?: number;
  testID?: string;
};

/** Six skill levels as bars: verified (purple), still to reach for the goal (soft), rest (track). */
export function LevelDots({ level, goal = 0, total = 6, testID }: Props) {
  const styles = useStyles();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Level ${level} of ${total}${
        goal ? `, goal level ${goal}` : ''
      }`}
      testID={testID}
    >
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        return (
          <View
            key={n}
            style={[
              styles.dot,
              n <= level ? styles.done : n <= goal ? styles.goal : null,
            ]}
          />
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: 4 },
  dot: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: t.colors.progressTrack,
  },
  done: { backgroundColor: t.colors.secondary },
  goal: {
    backgroundColor: t.colors.secondaryMuted,
    borderWidth: 1,
    borderColor: t.colors.secondary,
    borderStyle: 'dashed',
  },
}));
