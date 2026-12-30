import React from 'react';
import { Target } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import { Button, Card, EmptyState, ErrorState, Skeleton, Text } from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { currentLevel, levelDone } from '../../api/learnPath.mappers';
import type { LpExerciseRow, LpPath } from '../../models/learnPath.types';
import { LevelPanel } from '../LevelPanel';
import { LevelStepper } from '../LevelStepper';
import { SectionTitle } from '../SectionTitle';

type Props = {
  skill: LpPath;
  /** the level the student opened; null: the current one */
  levelId: number | null;
  onLevel: (id: number) => void;
  version: number;
  onOpenExercise: (exercise: LpExerciseRow) => void;
  onPractise: () => void;
};

/** One skill: its level path, the open level, and about the skill. Key it by skill id. */
export function SkillLevels({
  skill,
  levelId,
  onLevel,
  version,
  onOpenExercise,
  onPractise,
}: Props) {
  const styles = useStyles();
  const q = useAsyncData(() => learnPathApi.journey(skill.id), [version]);
  if (q.failed) {
    return (
      <Card>
        <ErrorState
          title="Couldn't load this skill"
          message={q.error}
          onRetry={q.retry}
          testID="learn.skill.error"
        />
      </Card>
    );
  }
  if (!q.data) {
    return (
      <View style={styles.gap} testID="learn.skill.loading">
        <Skeleton height={220} radius={16} />
        <Skeleton height={240} radius={16} />
      </View>
    );
  }
  const { path, subjects: levels } = q.data;
  if (levels.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Target}
          title="No levels yet"
          message="Your academic team has not added levels to this skill yet."
          testID="learn.noLevels"
        />
      </Card>
    );
  }
  const here = currentLevel(levels);
  const open =
    levels.find(l => l.id === levelId) ?? here ?? levels[levels.length - 1];
  const description = path?.description || skill.description;
  return (
    <View>
      <SectionTitle
        title="Level path"
        note={`${levels.filter(levelDone).length} of ${levels.length} done`}
      />
      <LevelStepper
        levels={levels}
        currentId={here?.id}
        selectedId={open.id}
        onSelect={onLevel}
      />
      <SectionTitle title={`Level ${open.no}`} />
      <LevelPanel
        key={open.id}
        pathId={skill.id}
        level={open}
        version={version}
        onOpen={onOpenExercise}
      />
      <SectionTitle title="About this skill" />
      <Card style={styles.about} testID="learn.about">
        {description ? (
          <Text variant="body" color="textSecondary">
            {description}
          </Text>
        ) : null}
        {path?.semester ? (
          <Text variant="caption" color="textSecondary">
            {`Semester: ${path.semester}`}
          </Text>
        ) : null}
        <Button
          label="Practice problems for this skill"
          variant="outline"
          size="sm"
          onPress={onPractise}
          testID="learn.practise"
        />
      </Card>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  gap: { gap: 14 },
  about: { gap: t.space.md, alignItems: 'flex-start' },
}));
