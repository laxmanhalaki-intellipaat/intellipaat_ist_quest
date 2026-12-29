import React from 'react';
import { Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text } from '@ui';
import type { Gate } from '../../models/skills.types';
import { Bar } from '../proto/Bar';

/** "How to reach Lx": the steps that verify a level. */
export function GatesCard({ gates }: { gates: Gate[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const done = gates.filter(g => g.status === 'done').length;
  return (
    <Card testID="learn.gates">
      <Text
        variant="caption"
        color="textSecondary"
        style={styles.count}
        testID="learn.gates.count"
      >
        {done} of {gates.length} steps done
      </Text>
      <Bar
        value={gates.length ? done / gates.length : 0}
        tone="gr"
        style={styles.bar}
      />
      {gates.map((g, i) => (
        <View key={g.title} style={styles.gate} testID={`learn.gate.${i}`}>
          <View
            style={[
              styles.icon,
              g.status === 'done' && styles.iconDone,
              g.status === 'now' && styles.iconNow,
            ]}
          >
            {g.status === 'done' ? (
              <Check size={16} color={colors.onPrimary} strokeWidth={2} />
            ) : g.status === 'now' ? (
              <Text variant="bodyStrong" color="primary">
                {i + 1}
              </Text>
            ) : (
              <Lock size={14} color={colors.textSecondary} />
            )}
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">{g.title}</Text>
            <Text variant="caption" color="textSecondary">
              {g.detail}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  count: { marginBottom: 6 },
  bar: { marginBottom: 6 },
  gate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 8,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  iconDone: { backgroundColor: t.colors.success },
  iconNow: {
    backgroundColor: t.colors.primarySoft,
    borderWidth: 2,
    borderColor: t.colors.primary,
  },
  flex: { flex: 1 },
}));
