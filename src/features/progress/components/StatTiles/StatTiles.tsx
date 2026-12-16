import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, Text } from '@ui';
import type { ProgressStats } from '../../models/progress.types';
import { formatXp } from '../../utils/progress';

/** Prototype stat cards (`.grid.g4`), 2 × 2 on phones; their `.ico` is hidden in the final skin. */
export function StatTiles({ stats }: { stats: ProgressStats }) {
  const styles = useStyles();
  const tiles = [
    {
      key: 'streak',
      value: `${stats.streakDays} days`,
      label: 'Current streak',
    },
    {
      key: 'solved',
      value: String(stats.problemsSolved),
      label: 'Problems solved',
    },
    { key: 'xp', value: formatXp(stats.xp), label: 'XP earned' },
    {
      key: 'badges',
      value: `${stats.badgesEarned} of ${stats.badgesTotal}`,
      label: 'Badges',
    },
  ];
  return (
    <View style={styles.grid}>
      {tiles.map(({ key, value, label }) => (
        <Card
          key={key}
          style={styles.tile}
          testID={`progress.stat.${key}`}
          accessible
          accessibilityLabel={`${label}: ${value}`}
        >
          <Text variant="stat">{value}</Text>
          <Text variant="caption" color="textSecondary">
            {label}
          </Text>
        </Card>
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // two per row: half the width minus half the gap
  tile: { flexBasis: '46%', flexGrow: 1 },
}));
