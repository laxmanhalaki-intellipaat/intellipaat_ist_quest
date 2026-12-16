import React from 'react';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { Skill } from '../../models/skills.types';
import {
  currentLevel,
  LEVELS,
  levelName,
  levelState,
} from '../../utils/levels';

type Props = {
  skill: Skill;
  selected: number;
  onSelect: (level: number) => void;
};

/**
 * Prototype `.stepper` (phone): six 40 pt discs on a track, "You are here"
 * above the current level, the selected level's name below.
 */
export function LevelStepper({ skill, selected, onSelect }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const cur = Math.min(currentLevel(skill), LEVELS.length);
  return (
    <Card testID="learn.stepper">
      <View style={styles.stepper}>
        <View style={styles.track} />
        <View style={[styles.fill, { width: `${((cur - 1) / 5) * 84}%` }]} />
        {LEVELS.map((protoName, i) => {
          const level = i + 1;
          const name = levelName(skill, level) || protoName;
          const state = levelState(skill, level);
          const isSel = level === selected;
          return (
            <Touchable
              key={name}
              onPress={() => onSelect(level)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSel }}
              accessibilityLabel={`Level ${level} ${name}, ${
                state === 'verified'
                  ? 'verified'
                  : state === 'current'
                  ? 'you are here'
                  : 'locked'
              }${level === skill.goal ? ', semester goal' : ''}`}
              style={styles.sn}
              testID={`learn.level.${level}`}
            >
              {state === 'current' ? (
                <View style={styles.hereWrap} pointerEvents="none">
                  <View style={styles.here}>
                    <Text variant="captionStrong" color="background">
                      You are here
                    </Text>
                    <View style={styles.hereArrow} />
                  </View>
                </View>
              ) : null}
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
              {isSel ? (
                <View style={styles.nameWrap} pointerEvents="none">
                  <Text variant="label" color="secondary" numberOfLines={1}>
                    {name}
                  </Text>
                </View>
              ) : null}
            </Touchable>
          );
        })}
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  // card padding = @ui Card default; room above for the "You are here" bubble and
  // below for the level name label
  stepper: { flexDirection: 'row', marginTop: 34, marginBottom: 36 },
  track: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    top: 18,
    height: 4,
    borderRadius: 4,
    backgroundColor: t.colors.surfaceMuted,
  },
  fill: {
    position: 'absolute',
    left: '8%',
    top: 18,
    height: 4,
    borderRadius: 4,
    backgroundColor: t.colors.secondary,
  },
  sn: { flex: 1, alignItems: 'center' },
  num: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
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
  // .here: ink pill 30 above the disc, 11 / 700, small arrow
  hereWrap: {
    position: 'absolute',
    top: -30,
    left: -40,
    right: -40,
    alignItems: 'center',
  },
  here: {
    paddingVertical: 3,
    paddingHorizontal: t.space.sm,
    borderRadius: t.radii.sm,
    backgroundColor: t.colors.textPrimary,
    alignItems: 'center',
  },
  hereArrow: {
    position: 'absolute',
    bottom: -4,
    width: 8,
    height: 8,
    backgroundColor: t.colors.textPrimary,
    transform: [{ rotate: '45deg' }],
  },
  nameWrap: {
    position: 'absolute',
    top: 52,
    left: -40,
    right: -40,
    alignItems: 'center',
  },
}));
