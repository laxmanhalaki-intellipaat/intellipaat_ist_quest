import React from 'react';
import { Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import { levelDone } from '../../api/learnPath.mappers';
import type { LpSubjectRow } from '../../models/learnPath.types';
import { LpTag } from '../LpTag';

type Props = {
  levels: LpSubjectRow[];
  /** "You are here" */
  currentId?: number;
  selectedId: number;
  onSelect: (id: number) => void;
};

/** "Level path": the skill's levels top to bottom. Tapping one shows its exercises. */
export function LevelStepper({
  levels,
  currentId,
  selectedId,
  onSelect,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card style={styles.card} testID="learn.stepper">
      {levels.map(l => {
        const done = levelDone(l);
        const here = l.id === currentId;
        const selected = l.id === selectedId;
        const state = done
          ? 'done'
          : here
          ? 'you are here'
          : l.locked
          ? 'locked'
          : 'not finished';
        return (
          <Touchable
            key={l.id}
            onPress={() => onSelect(l.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Level ${l.no} ${l.name}, ${state}`}
            style={styles.row}
            testID={`learn.level.${l.id}`}
          >
            <View style={[styles.ring, here && styles.ringOn]}>
              <View
                style={[
                  styles.num,
                  done && styles.numDone,
                  here && styles.numCurrent,
                ]}
              >
                {done ? (
                  <Check size={18} color={colors.onSecondary} strokeWidth={2} />
                ) : (
                  <Text
                    variant="bodyStrong"
                    color={here ? 'onPrimary' : 'textSecondary'}
                  >
                    {l.no}
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.flex}>
              <View style={styles.nameRow}>
                <Text
                  variant="bodyStrong"
                  color={selected ? 'secondary' : undefined}
                >
                  {l.name}
                </Text>
                {here ? <LpTag label="You are here" tone="pu" /> : null}
              </View>
              <Text variant="caption" color="textSecondary">
                {[
                  l.extra ? 'Extra level' : `Level ${l.no}`,
                  l.locked ? 'locked' : `${l.completed} of ${l.total} done`,
                ].join(' · ')}
              </Text>
            </View>
            {l.locked ? <Lock size={16} color={colors.textMuted} /> : null}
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
