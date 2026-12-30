import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { LevelExercises } from '../../components/LevelExercises';
import type { LpExerciseRow } from '../../models/learnPath.types';

type Params = { subjectId: string; pathId?: number };

/** One level of a skill (/lp/journey/{id}) from a link: its exercises. */
export function SubjectScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const { subjectId, pathId } = useRoute().params as Params;
  const q = useAsyncData(
    () => learnPathApi.subject(subjectId, pathId),
    [subjectId, pathId],
  );

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', {
          screen: 'LearnTab',
          params: {
            screen: 'Learn',
            params: { skillId: pathId ? String(pathId) : undefined },
          },
        });
  const open = (e: LpExerciseRow, subjectPathId: number) =>
    navigation.navigate('LearnExercise', {
      exerciseId: String(e.id),
      pathId: subjectPathId,
    });

  let body;
  if (q.loading) {
    body = (
      <View style={styles.gap} testID="lpSubject.loading">
        <Skeleton height={40} radius={12} />
        <Skeleton height={260} radius={16} />
        <Skeleton height={160} radius={16} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load this level"
          message={q.error}
          onRetry={q.retry}
          testID="lpSubject.error"
        />
      </Card>
    );
  } else if (q.data.locked) {
    body = (
      <Card>
        <EmptyState
          icon={Lock}
          title="This level is locked"
          message={q.data.message}
          testID="lpSubject.locked"
        />
      </Card>
    );
  } else {
    const s = q.data.data;
    body = (
      <View style={styles.gap}>
        <Text variant="display" accessibilityRole="header">
          {s.name}
        </Text>
        <LevelExercises subject={s} onOpen={e => open(e, s.pathId)} />
      </View>
    );
  }

  return (
    <Screen
      edges={[]}
      refreshing={q.refreshing}
      onRefresh={q.data ? q.refresh : undefined}
      contentStyle={styles.content}
      topBar={
        <Button
          label="Learn"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={back}
          testID="lpSubject.back"
        />
      }
      testID="lpSubject"
    >
      {body}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.md, paddingBottom: t.space.xxl },
  gap: { gap: 18 },
}));
