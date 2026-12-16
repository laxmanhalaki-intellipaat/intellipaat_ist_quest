import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';
import type { SkillSummary } from '../../models/today.types';
import { Tag } from '../Tag';

type Props = { skill: SkillSummary; onPress: () => void };

const LEVELS = 6;
const STRIPES = Array.from({ length: 8 });

/** Prototype `.skm` tile: level, semester goal, the 6 level bars and the next step. */
export function SkillCard({ skill, onPress }: Props) {
  const styles = useStyles();
  const reached = skill.level >= skill.goal;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${skill.name}, ${
        skill.level ? `level ${skill.level}` : 'not started'
      }, ${reached ? 'goal reached' : `goal level ${skill.goal}`}`}
      style={styles.card}
      testID={`today.skill.${skill.id}`}
    >
      <View style={styles.row}>
        <Text variant="bodyStrong" style={styles.flex}>
          {skill.name}
        </Text>
        <Tag
          label={reached ? 'Goal reached' : `Goal L${skill.goal}`}
          tone={reached ? 'gr' : 'or'}
        />
      </View>
      <Text variant="stat">
        {skill.level ? `L${skill.level}` : 'Not started'}
        {skill.levelName ? (
          <Text variant="body" color="textSecondary">
            {' '}
            {skill.levelName}
          </Text>
        ) : null}
      </Text>
      {/* .lvdots: verified = purple, levels still to reach for the goal = orange stripes */}
      <View style={styles.dots}>
        {Array.from({ length: LEVELS }, (_, i) => {
          const n = i + 1;
          const isGoal = n > skill.level && n <= skill.goal;
          return (
            <View
              key={n}
              style={[
                styles.dot,
                n <= skill.level && styles.done,
                isGoal && styles.goal,
              ]}
            >
              {isGoal
                ? STRIPES.map((__, k) => <View key={k} style={styles.stripe} />)
                : null}
            </View>
          );
        })}
      </View>
      <Text variant="body" color="textSecondary">
        Next: <Text variant="body">{skill.next}</Text>
      </Text>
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
  dots: { flexDirection: 'row', gap: 5 },
  dot: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: t.colors.progressTrack,
  },
  done: { backgroundColor: t.colors.secondary },
  goal: { backgroundColor: 'transparent' },
  stripe: {
    width: 6,
    marginRight: 3,
    backgroundColor: t.colors.primary,
  },
}));
