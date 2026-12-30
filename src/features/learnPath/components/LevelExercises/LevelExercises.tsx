import React from 'react';
import { Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, ProgressBar, Text, Touchable } from '@ui';
import type { LpExerciseRow, LpSubject } from '../../models/learnPath.types';
import { KindIcon, kindLabel } from '../KindIcon';
import { LpTag } from '../LpTag';

type Props = { subject: LpSubject; onOpen: (exercise: LpExerciseRow) => void };

/** A level's exercises, one card per difficulty (Beginner, Intermediate, Advanced). */
export function LevelExercises({ subject, onOpen }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  const xpLabel = (e: LpExerciseRow) =>
    e.status === 'done' && e.earnedXp !== e.baseXp
      ? `${e.earnedXp} / ${e.baseXp} XP`
      : `${e.baseXp} XP`;

  const status = (e: LpExerciseRow) => {
    if (e.status === 'done')
      return <LpTag label="Done" icon={Check} tone="gr" />;
    if (e.status === 'locked') return <LpTag label="Locked" icon={Lock} />;
    if (e.status === 'skipped') return <LpTag label="Skipped" />;
    return <LpTag label="Not started" tone="or" />;
  };

  return (
    <>
      {subject.levels.map(level => (
        <Card clip key={level.key} testID={`lpSubject.level.${level.key}`}>
          <View style={styles.levelHead}>
            <View style={styles.row}>
              <Text variant="title" style={styles.flex}>
                {level.name}
              </Text>
              {level.locked ? (
                <Lock size={16} color={colors.textMuted} />
              ) : (
                <Text variant="captionStrong" color="textSecondary">
                  {`${level.completed} of ${level.total} done`}
                </Text>
              )}
            </View>
            {level.locked ? (
              <Text
                variant="caption"
                color="textSecondary"
                testID={`lpSubject.level.${level.key}.lock`}
              >
                {level.lockMessage ?? 'Locked'}
              </Text>
            ) : (
              <ProgressBar
                value={level.progress}
                width="100%"
                tone={level.progress >= 1 ? 'success' : 'secondary'}
              />
            )}
          </View>
          {level.exercises.map(e => {
            const locked = e.status === 'locked' || level.locked;
            return (
              <Touchable
                key={e.id}
                onPress={() => onOpen(e)}
                disabled={locked}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                accessibilityLabel={`${kindLabel(e.kind)}: ${e.title}, ${
                  locked
                    ? 'locked'
                    : e.status === 'done'
                    ? 'done'
                    : 'not started'
                }`}
                style={styles.exercise}
                testID={`lpSubject.ex.${e.id}`}
              >
                <KindIcon kind={e.kind} locked={locked} />
                <View style={styles.flex}>
                  <Text
                    variant="subtitle"
                    color={locked ? 'textSecondary' : 'textPrimary'}
                  >
                    {e.title}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {[
                      kindLabel(e.kind),
                      e.minutes ? `~${e.minutes} min` : null,
                      xpLabel(e),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                {status(
                  locked && e.status !== 'done'
                    ? { ...e, status: 'locked' }
                    : e,
                )}
              </Touchable>
            );
          })}
        </Card>
      ))}
    </>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  levelHead: {
    gap: t.space.sm,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingTop: t.layout.cardPaddingY,
    paddingBottom: t.space.md,
  },
  exercise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: t.space.md,
    paddingHorizontal: t.layout.cardPaddingX,
    borderTopWidth: 1,
    borderTopColor: t.colors.divider,
  },
}));
