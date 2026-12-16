import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openExternal } from '@services/links/openLink';
import { radii, typography } from '@theme';
import {
  Button,
  ErrorState,
  ProgressBar,
  Skeleton,
  Text,
  Touchable,
  toast,
} from '@ui';
import { programsApi } from '../api/programs.api';
import type { WeekItem } from '../models/programs.types';
import { GithubCard } from './detail/GithubCard';
import { PullRequestsCard } from './detail/PullRequestsCard';
import { ReviewsCard } from './detail/ReviewsCard';
import { P, ProtoAvatar, S, T, Tag } from './proto';

/**
 * pgMine() for GSoC: progress card + gsoc3(), from GET /quest/programs, the
 * cohort's detail (PRs, reviews, report weeks) and GET /quest/mentor (tasks).
 */
export function GsocView() {
  const navigation = useNavigation();
  const q = useAsyncData(programsApi.getGsoc);

  if (q.loading) {
    return (
      <View style={styles.stack} testID="programs.gsoc.loading">
        <Skeleton height={220} radius={radii.lg} />
        <Skeleton height={260} radius={radii.lg} />
      </View>
    );
  }
  if (q.failed || !q.data) {
    return (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load your program"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="programs.gsoc.error"
        />
      </View>
    );
  }

  const d = q.data;
  const openProgram = () =>
    navigation.navigate('Program', { programId: d.programId });
  const onWeek = (item: WeekItem) => {
    if (item.action === 'report') openProgram();
    else if (item.taskId)
      navigation.navigate('ProgramTask', { taskId: item.taskId });
  };

  return (
    <View testID="programs.gsoc">
      {/* .pg-prog */}
      <View
        style={[S.card, S.pad, styles.mb18, styles.prog]}
        testID="programs.gsoc.progress"
      >
        <View>
          <Text style={[T.xs, T.mut]}>{d.cohort}</Text>
          <View style={styles.weekRow}>
            <Text style={styles.week} testID="programs.gsoc.week">
              Week {d.week} of {d.weeks}
            </Text>
            <Tag label={d.statusLabel} tone="gr" />
          </View>
          <ProgressBar
            value={d.week / d.weeks}
            tone="secondary"
            width="100%"
            height={10}
          />
          <Text style={[T.xs, T.mut, styles.mt8]}>{d.progressNote}</Text>
        </View>
        <View style={styles.stats}>
          {d.stats.map(s => (
            <View key={s.label} style={styles.stat}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={[T.xs, T.mut]}>{s.label}</Text>
            </View>
          ))}
        </View>
        <Button
          label="Milestones and reports"
          trailingIcon={ArrowRight}
          variant="outline"
          size="sm"
          onPress={openProgram}
          style={styles.start}
          testID="programs.gsoc.openProgram"
        />
      </View>

      {/* .split: This week | GitHub + mentor */}
      <View style={[styles.stack, styles.mb18]}>
        <View style={[S.card, S.pad]} testID="programs.gsoc.thisWeek">
          <View style={S.sec}>
            <Text style={[T.h2, S.flex]}>This week</Text>
            <Tag label={d.cohortTag} />
          </View>
          {d.thisWeek.length === 0 ? (
            <Text style={[T.sm, T.mut]}>Nothing due this week.</Text>
          ) : null}
          {d.thisWeek.map((item, i) => (
            <View key={item.id} style={[S.lrow, i > 0 && S.listDivider]}>
              <View style={S.flex}>
                <Text style={T.itemTitle}>{item.title}</Text>
                <Text style={[T.xs, T.mut]}>{item.subtitle}</Text>
              </View>
              <Button
                label={item.actionLabel}
                variant="outline"
                size="sm"
                onPress={() => onWeek(item)}
                testID={`programs.week.${item.id}`}
              />
            </View>
          ))}
        </View>

        <GithubCard />

        <View
          style={[S.card, S.pad, S.row, styles.gap14]}
          testID="programs.gsoc.mentor"
        >
          <ProtoAvatar initials={d.mentor.initials} />
          <View style={S.flex}>
            <Text style={T.itemTitle}>{d.mentor.name}</Text>
            <Text style={[T.xs, T.mut]}>{d.mentor.replyNote}</Text>
          </View>
        </View>
      </View>

      {/* .grid.g2: Pull requests | Mentor reviews */}
      <View style={[styles.stack, styles.mb18]}>
        <PullRequestsCard
          pullRequests={d.detail.pullRequests}
          canAdd={d.detail.canAddPullRequest}
          onOpen={url => openExternal(url)}
          onAdd={async (url, title) => {
            await programsApi.addPullRequest(d.programId, url, title);
            toast.success('Added. Waiting for your mentor to check it');
            await q.refresh();
          }}
        />
        <ReviewsCard
          reviews={d.detail.reviews}
          onRespond={async (reviewId, response, text) => {
            await programsApi.respondToReview(reviewId, response, text);
            toast.success('Response sent');
            await q.refresh();
          }}
        />
      </View>

      {/* Your tasks */}
      <View style={S.sec}>
        <Text style={[T.h2, S.flex]}>Your tasks</Text>
      </View>
      <View style={styles.cols} testID="programs.gsoc.tasks">
        {d.taskColumns.map(col => (
          <View key={col.title} style={styles.col}>
            <Text style={T.itemTitle}>
              {col.title}{' '}
              <Text style={[T.sm, T.mut]}>· {col.tasks.length}</Text>
            </Text>
            {col.tasks.map(task => (
              <Touchable
                key={task.id}
                onPress={() =>
                  navigation.navigate('ProgramTask', { taskId: task.id })
                }
                style={styles.tk}
                testID={`programs.task.${task.id}`}
              >
                <Text style={T.itemTitle}>{task.title}</Text>
                <Text style={[T.xs, T.mut, styles.mt4]}>{task.note}</Text>
              </Touchable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 18 },
  mb18: { marginBottom: 18 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  gap14: { gap: 14 },
  start: { alignSelf: 'flex-start' },
  prog: { gap: 20 },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    marginBottom: 10,
  },
  week: { ...typography.headline, color: P.ink },
  stats: { flexDirection: 'row', gap: 28 },
  stat: { gap: 2 },
  statValue: { ...typography.stat, color: P.ink },
  cols: { gap: 14 },
  col: {
    backgroundColor: P.soft,
    borderRadius: radii.lg,
    padding: 14,
    gap: 10,
  },
  tk: {
    backgroundColor: P.card,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
});
