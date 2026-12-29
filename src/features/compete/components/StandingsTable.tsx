import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import type { StandingRow } from '../models/compete.types';

type Props = {
  rows: StandingRow[];
  /** last line: "Frozen at 60 min left · results stay provisional…" */
  note?: string;
  testID?: string;
};

/** Contest standings: rank, team, problems solved, time; your row is tinted. */
export function StandingsTable({ rows, note, testID }: Props) {
  const styles = useStyles();
  return (
    <View testID={testID}>
      <View style={[styles.row, styles.divider]}>
        <Text variant="caption" color="textSecondary" style={styles.rank}>
          #
        </Text>
        <Text variant="caption" color="textSecondary" style={styles.team}>
          Team
        </Text>
        <Text variant="caption" color="textSecondary" style={styles.solved}>
          Solved
        </Text>
        <Text variant="caption" color="textSecondary" style={styles.time}>
          Time
        </Text>
      </View>
      {rows.map((r, i) => (
        <View
          // tied teams share a rank
          key={`${r.rank}-${i}`}
          style={[styles.row, styles.divider, r.isYou && styles.you]}
          testID={testID ? `${testID}.row.${r.rank}` : undefined}
          accessible
          accessibilityLabel={`Rank ${r.rank}, ${r.team}${
            r.isYou ? ', your team' : ''
          }, ${r.solved} solved, ${r.time} minutes`}
        >
          <Text variant="bodyStrong" style={styles.rank}>
            {r.rank}
          </Text>
          <Text
            variant={r.isYou ? 'bodyStrong' : 'body'}
            style={styles.team}
            numberOfLines={1}
          >
            {r.isYou ? `${r.team} (you)` : r.team}
          </Text>
          <Text variant="body" style={styles.solved}>
            {r.solved}
          </Text>
          <Text variant="body" style={styles.time}>
            {r.time}
          </Text>
        </View>
      ))}
      {note ? (
        <Text variant="caption" color="textSecondary" style={styles.note}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 38,
    paddingRight: 6,
    // same width as the orange edge of your row, so columns line up
    borderLeftWidth: 3,
    borderLeftColor: t.colors.surface,
    paddingLeft: 4,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.divider,
  },
  you: {
    backgroundColor: t.colors.primarySoft,
    borderLeftColor: t.colors.primary,
  },
  rank: { width: 28 },
  team: { flex: 1, paddingRight: t.space.sm },
  solved: { width: 60 },
  time: { width: 44 },
  note: { paddingTop: t.space.md },
}));
