import React from 'react';
import { Info } from 'lucide-react-native';
import { Alert, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { Skill } from '../../models/skills.types';
import { UNLOCK_ORDER } from '../../utils/levels';
import { CardHead } from '../proto/CardHead';

const GOAL_TIP =
  'Your class goal overrides the semester default. A goal set just for you overrides both.';

/** "About this goal": who set it, how levels open, verified level. */
export function GoalInfoCard({ skill }: { skill: Skill }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const order = UNLOCK_ORDER[skill.unlockOrder];
  const info = skill.goalInfo;
  // same rows as the web app's "About this goal"
  const rows: [string, string][] = [
    ['Semester goal', info.goal],
    ...(info.due ? ([['Due', info.due]] as [string, string][]) : []),
    ['Status', info.status],
    ['How levels open', order.label],
    [
      'Your verified level',
      skill.level ? `L${skill.level} · verified` : 'None yet',
    ],
  ];
  return (
    <Card testID="learn.goalInfo">
      <CardHead
        title="About this goal"
        right={
          <Touchable
            onPress={() => Alert.alert('About this goal', GOAL_TIP)}
            accessibilityRole="button"
            accessibilityLabel="About goals"
            style={styles.tip}
          >
            <Info size={16} color={colors.textSecondary} />
          </Touchable>
        }
      />
      {rows.map(([k, v], i) => (
        <View
          key={k}
          testID={`learn.goalInfo.${k}`}
          style={[styles.row, i < rows.length - 1 && styles.divider]}
        >
          <Text variant="body" color="textSecondary" style={styles.flex}>
            {k}
          </Text>
          <Text variant="bodyStrong">{v}</Text>
        </View>
      ))}
      <Text variant="caption" color="textSecondary" style={styles.note}>
        {order.note}
      </Text>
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
  // .lrow (padding 8 0) with a 1px line between rows
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: t.space.sm,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  flex: { flex: 1 },
  note: { marginTop: t.space.sm },
}));
