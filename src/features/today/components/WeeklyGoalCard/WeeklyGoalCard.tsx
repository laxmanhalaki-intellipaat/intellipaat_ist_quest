import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, LinkButton, ProgressRing, Text } from '@ui';
import type { WeeklyGoal } from '../../models/today.types';

type Props = { goal: WeeklyGoal; onFindProblem: () => void };

export function WeeklyGoalCard({ goal, onFindProblem }: Props) {
  const styles = useStyles();
  return (
    <Card style={styles.card} testID="today.weeklyGoal">
      <ProgressRing
        value={goal.done / goal.target}
        size={84}
        stroke={9}
        label={<Text variant="headline">{`${goal.done}/${goal.target}`}</Text>}
        accessibilityLabel={`Weekly goal: ${goal.done} of ${goal.target} problems solved this week`}
      />
      <View style={styles.flex}>
        <Text variant="cardTitle">Weekly goal</Text>
        {goal.note ? (
          <Text variant="body" color="textSecondary">
            {goal.note}
          </Text>
        ) : null}
        <View style={styles.link}>
          <LinkButton
            label="Find a problem"
            chevron
            onPress={onFindProblem}
            testID="today.findProblem"
          />
        </View>
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.lg,
  },
  flex: { flex: 1 },
  link: { marginTop: 6, alignSelf: 'flex-start' },
}));
