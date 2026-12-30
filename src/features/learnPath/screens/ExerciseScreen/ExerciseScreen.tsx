import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Code,
  ExternalLink,
  FileText,
  Lock,
} from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { openLink } from '@services/links/openLink';
import { openWebApp } from '@services/links/webApp';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  toast,
} from '@ui';
import { learnPathApi, webExerciseUrl } from '../../api/learnPath.api';
import { ContentBlocks } from '../../components/ContentBlocks';
import { KindIcon, kindLabel } from '../../components/KindIcon';
import { QuizView } from '../../components/QuizView';
import type { LpExercise } from '../../models/learnPath.types';

type Params = { exerciseId: string; pathId?: number };

/** Kinds the student finishes with "Mark as done". */
const MARKABLE = ['text', 'pdf', 'video'];

/**
 * One learning-path exercise (/lp/exercise/{id}): reading, PDF and video
 * (content + "Mark as done"), quiz (answer, then see the result) and
 * code (solved on the web for now).
 */
export function ExerciseScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { exerciseId, pathId } = useRoute().params as Params;
  const q = useAsyncData(
    () => learnPathApi.exercise(exerciseId, pathId),
    [exerciseId, pathId],
  );
  const [marking, setMarking] = useState(false);

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', { screen: 'LearnTab' });

  const update = (fn: (e: LpExercise) => LpExercise) =>
    q.setData(d => (d.locked ? d : { ...d, data: fn(d.data) }));

  const markDone = async (ex: LpExercise) => {
    setMarking(true);
    try {
      const r = await learnPathApi.complete(ex.id, ex.pathId);
      update(e => ({ ...e, completed: true, earnedXp: r.xp ?? e.baseXp }));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setMarking(false);
    }
  };

  let body;
  if (q.loading) {
    body = (
      <View style={styles.gap} testID="lpExercise.loading">
        <Skeleton height={60} radius={12} />
        <Skeleton height={220} radius={16} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load this exercise"
          message={q.error}
          onRetry={q.retry}
          testID="lpExercise.error"
        />
      </Card>
    );
  } else if (q.data.locked) {
    body = (
      <Card>
        <EmptyState
          icon={Lock}
          title="This exercise is locked"
          message={q.data.message}
          testID="lpExercise.locked"
        />
      </Card>
    );
  } else {
    const ex = q.data.data;
    const meta = [
      kindLabel(ex.kind),
      ex.minutes ? `~${ex.minutes} min` : null,
      ex.completed && ex.earnedXp !== ex.baseXp
        ? `${ex.earnedXp} / ${ex.baseXp} XP`
        : ex.baseXp
        ? `${ex.baseXp} XP`
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

    let main;
    if (ex.kind === 'mcq') {
      main = (
        <QuizView
          exerciseId={ex.id}
          pathId={ex.pathId}
          onSubmitted={quiz =>
            // a quiz with a pass mark is done only once it's passed
            (quiz.passPercent === 0 || quiz.passed) &&
            update(e => ({
              ...e,
              completed: true,
              earnedXp: quiz.result?.xp ?? e.earnedXp,
            }))
          }
        />
      );
    } else if (ex.kind === 'code') {
      main = (
        <Card style={styles.notice} testID="lpExercise.code">
          <Code size={20} color={colors.secondary} />
          <View style={styles.flex}>
            <Text variant="bodyStrong">
              Code exercises open on the web for now
            </Text>
            <Text variant="body" color="textSecondary" style={styles.mt4}>
              Write, run and submit your code on the IST website. Your XP shows
              here once you pass.
            </Text>
            <Button
              label="Solve on web"
              icon={ExternalLink}
              size="sm"
              style={styles.mt12}
              onPress={() => openWebApp(webExerciseUrl(ex.id, ex.pathId))}
              testID="lpExercise.solveOnWeb"
            />
          </View>
        </Card>
      );
    } else {
      main = (
        <>
          {ex.content.length > 0 || ex.pdfUrl ? (
            <Card style={styles.gapSm}>
              <ContentBlocks blocks={ex.content} />
              {ex.pdfUrl ? (
                <View style={styles.start}>
                  <Button
                    label="Open document"
                    icon={FileText}
                    variant="primarySoftOutline"
                    size="sm"
                    onPress={() =>
                      ex.pdfUrl && openLink(ex.pdfUrl, { title: ex.title })
                    }
                    testID="lpExercise.openDocument"
                  />
                </View>
              ) : null}
            </Card>
          ) : null}
          {MARKABLE.includes(ex.kind) ? (
            ex.completed ? (
              <View style={styles.done} testID="lpExercise.done">
                <CircleCheck size={20} color={colors.success} />
                <Text variant="bodyStrong" color="success">
                  {ex.earnedXp > 0 ? `Done · +${ex.earnedXp} XP` : 'Done'}
                </Text>
              </View>
            ) : (
              <Button
                label="Mark as done"
                icon={Check}
                loading={marking}
                onPress={() => markDone(ex)}
                testID="lpExercise.markDone"
              />
            )
          ) : null}
        </>
      );
    }

    body = (
      <View style={styles.gap}>
        <View style={styles.head}>
          <KindIcon kind={ex.kind} />
          <View style={styles.flex}>
            <Text variant="caption" color="textSecondary">
              {`${ex.subjectName} · ${ex.levelName}`}
            </Text>
            <Text
              variant="headline"
              accessibilityRole="header"
              testID="lpExercise.title"
            >
              {ex.title}
            </Text>
            <Text
              variant="caption"
              color="textSecondary"
              testID="lpExercise.meta"
            >
              {meta}
            </Text>
          </View>
        </View>
        {main}
      </View>
    );
  }

  return (
    <Screen
      edges={['top', 'bottom']}
      refreshing={q.refreshing}
      onRefresh={q.data ? q.refresh : undefined}
      contentStyle={styles.content}
      topBar={
        <Button
          label="Back"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={back}
          testID="lpExercise.back"
        />
      }
      testID="lpExercise"
    >
      {body}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.md, paddingBottom: t.space.xxl },
  gap: { gap: t.space.lg },
  gapSm: { gap: t.space.md },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.md },
  start: { alignItems: 'flex-start' },
  notice: { flexDirection: 'row', gap: t.space.md },
  mt4: { marginTop: t.space.xs },
  mt12: { marginTop: t.space.md, alignSelf: 'flex-start' },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.sm,
    paddingVertical: t.space.md,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.successSoft,
  },
}));
