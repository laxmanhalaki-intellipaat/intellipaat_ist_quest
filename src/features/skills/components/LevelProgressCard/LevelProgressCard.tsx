import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, ProgressRing, Text } from '@ui';
import type { Skill } from '../../models/skills.types';
import { levelName, MAX_LEVEL } from '../../utils/levels';

/** Ring with progress to the next level, time left and XP. */
export function LevelProgressCard({ skill }: { skill: Skill }) {
  const styles = useStyles();
  const next = Math.min(MAX_LEVEL, skill.level + 1);
  return (
    <Card style={styles.card} testID="learn.levelProgress">
      <ProgressRing
        value={skill.progressPct / 100}
        size={84}
        stroke={9}
        label={<Text variant="headline">{`${skill.progressPct}%`}</Text>}
        accessibilityLabel={`${skill.progressPct}% progress to level ${next}`}
      />
      <View style={styles.flex}>
        <Text variant="caption" color="textSecondary">
          Progress to L{next}
        </Text>
        <Text variant="bodyStrong">
          {skill.level >= skill.goal
            ? 'Goal reached'
            : `L${next} ${levelName(skill, next)}`}
        </Text>
        <Text variant="caption" color="textSecondary">
          {skill.progressNote}
        </Text>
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
}));
