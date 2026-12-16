import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft, Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ProgressBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { KindIcon, kindLabel } from '../../components/KindIcon';
import { LpTag } from '../../components/LpTag';
import type { LpExerciseRow } from '../../models/learnPath.types';

type Params = { subjectId: string; pathId?: number };

/** One subject of a path (/lp/journey/{id}): its levels and exercises. */
export function SubjectScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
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
            screen: 'LearnPath',
            params: pathId ? { pathId } : undefined,
          },
        });
  const open = (e: LpExerciseRow, subjectPathId: number) =>
    navigation.navigate('LearnExercise', {
      exerciseId: String(e.id),
      pathId: subjectPathId,
    });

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
          title="Couldn't load this subject"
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
          title="This subject is locked"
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
        {s.levels.map(level => (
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
                  onPress={() => open(e, s.pathId)}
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
          label="Path"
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
