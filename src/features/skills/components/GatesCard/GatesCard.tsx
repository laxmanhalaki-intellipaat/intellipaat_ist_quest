import React from 'react';
import { Check, Info, Lock } from 'lucide-react-native';
import { Alert, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { Gate } from '../../models/skills.types';
import { Bar } from '../proto/Bar';
import { CardHead } from '../proto/CardHead';

const GATES_TIP =
  'These are the steps your academic team set for this level. All of them must be done before the level is verified.';

type Props = { level: number; gates: Gate[] };

/** "How to reach Lx": the 4 steps that verify a level. */
export function GatesCard({ level, gates }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const done = gates.filter(g => g.status === 'done').length;
  return (
    <Card testID="learn.gates">
      <CardHead
        title={`How to reach L${level}`}
        right={
          <Touchable
            onPress={() => Alert.alert(`How to reach L${level}`, GATES_TIP)}
            accessibilityRole="button"
            accessibilityLabel="About these steps"
            style={styles.tip}
            testID="learn.gates.info"
          >
            <Info size={16} color={colors.textSecondary} />
          </Touchable>
        }
      />
      <Text
        variant="caption"
        color="textSecondary"
        style={styles.count}
        testID="learn.gates.count"
      >
        {done} of {gates.length} steps done
      </Text>
      <Bar value={done / gates.length} tone="gr" style={styles.bar} />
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
            <Text
              variant="captionStrong"
              color={
                g.status === 'done'
                  ? 'success'
                  : g.status === 'now'
                  ? 'primary'
                  : 'textSecondary'
              }
            >
              {g.detail}
            </Text>
            <Text variant="caption" color="textSecondary" style={styles.help}>
              {g.help}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  tip: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { marginBottom: 6 },
  bar: { marginBottom: 6 },
  // .gate: 14 vertical padding, 14 gap, 32 status disc
  gate: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
  help: { marginTop: 2 },
}));
