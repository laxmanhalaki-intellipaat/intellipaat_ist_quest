import React from 'react';
import { StyleSheet, View } from 'react-native';
import { typography } from '@theme';
import { Text } from '@ui';
import type { Stage } from '../models/programs.types';
import { P, T } from './proto';

/** .stg: 6 high bars (done green, current orange), 2 columns on phones. */
export function Stages({
  stages,
  testID,
}: {
  stages: Stage[];
  testID?: string;
}) {
  const rows: Stage[][] = [];
  for (let i = 0; i < stages.length; i += 2) rows.push(stages.slice(i, i + 2));
  return (
    <View style={styles.grid} testID={testID}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((s, i) => (
            <View
              key={s.label}
              style={styles.cell}
              testID={testID ? `${testID}.${r * 2 + i}` : undefined}
            >
              <View
                style={[
                  styles.bar,
                  s.state === 'done' && styles.done,
                  s.state === 'current' && styles.current,
                ]}
              />
              <Text style={styles.label}>{s.label}</Text>
              <Text style={[T.xs, T.mut]}>{s.note}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1, gap: 6 },
  bar: { height: 6, borderRadius: 6, backgroundColor: P.soft },
  done: { backgroundColor: P.gr },
  current: { backgroundColor: P.or },
  label: { ...typography.captionStrong, color: P.mut },
});
