import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, ProgressRing, Text } from '@ui';
import type { Skill } from '../../models/skills.types';
import { levelLabel, MAX_LEVEL } from '../../utils/levels';

/** The skill at a glance: verified level, semester goal, progress to the next level. */
export function SkillSummaryCard({ skill }: { skill: Skill }) {
  const styles = useStyles();
  const next = Math.min(MAX_LEVEL, skill.level + 1);
  const { goal, due, status } = skill.goalInfo;
  // with no goal the status only repeats "Not set"
  const track = [due ? `Due ${due}` : null, skill.goal > 0 ? status : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card style={styles.card} testID="learn.summary">
      <View style={styles.flex}>
        <Text variant="caption" color="textSecondary">
          {skill.fullName}
        </Text>
        <Text variant="headline" testID="learn.summary.level">
          {levelLabel(skill.level, skill)}
        </Text>
        <Text variant="caption" color="textSecondary">
          Semester goal: {goal}
        </Text>
        {track ? (
          <Text variant="caption" color="textSecondary">
            {track}
          </Text>
        ) : null}
      </View>
      <ProgressRing
        value={skill.progressPct / 100}
        size={62}
        stroke={7}
        label={<Text variant="label">{`${skill.progressPct}%`}</Text>}
        accessibilityLabel={`${skill.progressPct}% progress to level ${next}`}
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  card: { flexDirection: 'row', alignItems: 'center', gap: t.space.lg },
  flex: { flex: 1, gap: 2 },
}));
