import React from 'react';
import { Lock, Play } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ProgressRing,
  Skeleton,
  Text,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { levelDone, nextExercise, plural } from '../../api/learnPath.mappers';
import type { LpExerciseRow, LpSubjectRow } from '../../models/learnPath.types';
import { kindLabel } from '../KindIcon';
import { LevelExercises } from '../LevelExercises';
import { LpTag } from '../LpTag';

type Props = {
  pathId: number;
  level: LpSubjectRow;
  /** changes when the screen refreshes */
  version: number;
  onOpen: (exercise: LpExerciseRow) => void;
};

const exerciseLine = (e: LpExerciseRow) =>
  [
    kindLabel(e.kind),
    e.minutes ? `${e.minutes} min` : null,
    e.baseXp ? `${e.baseXp} XP` : null,
  ]
    .filter(Boolean)
    .join(' · ');

/** The open level: next step, progress and its exercises. Key it by level id. */
export function LevelPanel({ pathId, level, version, onOpen }: Props) {
  const styles = useStyles();
  const q = useAsyncData(
    () =>
      level.locked
        ? Promise.resolve(null)
        : learnPathApi.subject(level.id, pathId),
    [version, level.locked],
  );

  const locked = level.locked
    ? level.lockMessage ?? 'Finish the level before this one first.'
    : q.data?.locked
    ? q.data.message
    : null;
  if (locked) {
    return (
      <Card>
        <EmptyState
          icon={Lock}
          title={`Level ${level.no} ${level.name} is locked`}
          message={locked}
          testID="learn.level.locked"
        />
      </Card>
    );
  }
  if (q.failed) {
    return (
      <Card>
        <ErrorState
          title="Couldn't load this level"
          message={q.error}
          onRetry={q.retry}
          testID="learn.level.error"
        />
      </Card>
    );
  }
  const subject = q.data && !q.data.locked ? q.data.data : null;
  if (!subject) {
    return (
      <View style={styles.gap} testID="learn.level.loading">
        <Skeleton height={130} radius={16} />
        <Skeleton height={240} radius={16} />
      </View>
    );
  }

  const next = nextExercise(subject);
  const hasExercises = subject.levels.some(l => l.exercises.length > 0);
  return (
    <View style={styles.gap}>
      {next ? (
        <Card testID="learn.nextStep">
          <Text variant="label" color="primary">
            YOUR NEXT STEP
          </Text>
          <Text
            variant="cardTitle"
            style={styles.title}
            testID="learn.nextStep.title"
          >
            {next.title}
          </Text>
          <Text variant="caption" color="textSecondary">
            {`Level ${level.no} ${level.name} · ${exerciseLine(next)}`}
          </Text>
          <Button
            label={level.completed > 0 ? 'Continue' : 'Start'}
            icon={Play}
            onPress={() => onOpen(next)}
            style={styles.button}
            testID="learn.nextStep.open"
          />
        </Card>
      ) : null}
      <Card testID="learn.levelCard">
        <View style={styles.head}>
          <View style={styles.flex}>
            <Text variant="title">{`Level ${level.no}: ${level.name}`}</Text>
            <Text variant="caption" color="textSecondary">
              {`${level.completed} of ${plural(level.total, 'exercise')} done`}
            </Text>
            {levelDone(level) ? <LpTag label="Done" tone="gr" /> : null}
          </View>
          <ProgressRing
            value={level.percent / 100}
            size={62}
            stroke={7}
            label={<Text variant="label">{`${level.percent}%`}</Text>}
            accessibilityLabel={`${level.percent}% of level ${level.no} done`}
          />
        </View>
        {level.description ? (
          <Text variant="body" color="textSecondary" style={styles.mt}>
            {level.description}
          </Text>
        ) : null}
        <Text
          variant="caption"
          color="textSecondary"
          style={styles.mt}
          testID="learn.level.order"
        >
          {!hasExercises
            ? 'Exercises for this level will show here.'
            : subject.openAll
            ? 'All exercises are open. Do them in any order.'
            : 'Finish each exercise to open the next one.'}
        </Text>
      </Card>
      <LevelExercises subject={subject} onOpen={onOpen} />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  gap: { gap: 14 },
  flex: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: t.space.lg },
  title: { marginVertical: 4 },
  button: { marginTop: t.space.md },
  mt: { marginTop: t.space.sm },
}));
