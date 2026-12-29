import React from 'react';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { Skill } from '../../models/skills.types';
import { LEVELS, levelName, levelState } from '../../utils/levels';
import { Tag } from '../proto/Tag';

type Props = {
  skill: Skill;
  selected: number;
  onSelect: (level: number) => void;
};

/**
 * "Level path": the six levels top to bottom with "Semester goal" and "You are
 * here" tags. Tapping a level shows its next step, topics and steps.
 */
export function LevelStepper({ skill, selected, onSelect }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card style={styles.card} testID="learn.stepper">
      {LEVELS.map((protoName, i) => {
        const level = i + 1;
        const name = levelName(skill, level) || protoName;
        const state = levelState(skill, level);
        const isSel = level === selected;
        const isGoal = level === skill.goal;
        return (
          <Touchable
            key={level}
            onPress={() => onSelect(level)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSel }}
            accessibilityLabel={`Level ${level} ${name}, ${
              state === 'verified'
                ? 'verified'
                : state === 'current'
                ? 'you are here'
                : 'locked'
            }${isGoal ? ', semester goal' : ''}`}
            style={styles.row}
            testID={`learn.level.${level}`}
          >
            <View style={[styles.ring, state === 'current' && styles.ringOn]}>
              <View
                style={[
                  styles.num,
                  state === 'verified' && styles.numDone,
                  state === 'current' && styles.numCurrent,
                ]}
              >
                {state === 'verified' ? (
                  <Check size={18} color={colors.onSecondary} strokeWidth={2} />
                ) : (
                  <Text
                    variant="bodyStrong"
                    color={state === 'current' ? 'onPrimary' : 'textSecondary'}
                  >
                    {level}
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.flex}>
              <View style={styles.nameRow}>
                <Text
                  variant="bodyStrong"
                  color={isSel && state !== 'current' ? 'secondary' : undefined}
                >
                  {name}
                </Text>
                {isGoal ? <Tag label="Semester goal" tone="or" /> : null}
                {state === 'current' ? (
                  <Tag label="You are here" tone="pu" />
                ) : null}
              </View>
              <Text variant="caption" color="textSecondary">
                Level {level}
                {state === 'verified' ? ' · verified' : ''}
              </Text>
            </View>
          </Touchable>
        );
      })}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  card: { gap: t.space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  // soft halo around the current level; same box for all so the discs line up
  ring: { padding: 3, borderRadius: 24 },
  ringOn: { backgroundColor: t.colors.warningSoft },
  num: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  numDone: {
    backgroundColor: t.colors.secondary,
    borderColor: t.colors.secondary,
  },
  numCurrent: {
    backgroundColor: t.colors.primary,
    borderColor: t.colors.primary,
  },
  flex: { flex: 1 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 6,
    rowGap: 2,
  },
}));
