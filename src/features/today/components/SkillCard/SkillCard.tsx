import React from 'react';
import { View } from 'react-native';
import { plural } from '@features/learnPath';
import { makeStyles } from '@theme';
import { ProgressBar, Text, Touchable } from '@ui';
import type { SkillSummary } from '../../models/today.types';
import { Tag } from '../Tag';

type Props = { skill: SkillSummary; onPress: () => void };

/** One Learn skill (web `.skm`): levels done, progress and the level the student is on. */
export function SkillCard({ skill, onPress }: Props) {
  const styles = useStyles();
  const of = `of ${plural(skill.levels, 'level')} done`;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        skill.name,
        skill.started ? `${skill.levelsDone} ${of}` : 'not started',
        skill.now ? `now: ${skill.now}` : null,
      ]
        .filter(Boolean)
        .join(', ')}
      style={styles.card}
      testID={`today.skill.${skill.id}`}
    >
      <View style={styles.row}>
        <Text variant="bodyStrong" style={styles.flex}>
          {skill.name}
        </Text>
        {skill.done ? <Tag label="Done" tone="gr" /> : null}
      </View>
      <Text variant="stat">
        {skill.started ? String(skill.levelsDone) : 'Not started'}
        {skill.started ? (
          <Text variant="body" color="textSecondary">
            {` ${of}`}
          </Text>
        ) : null}
      </Text>
      <ProgressBar value={skill.progress} width="100%" tone="secondary" />
      {skill.now ? (
        <Text variant="body" color="textSecondary">
          Now: <Text variant="body">{skill.now}</Text>
        </Text>
      ) : null}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    gap: t.space.md,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.surface,
    ...t.shadows.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
}));
