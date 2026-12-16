import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft, Check, ListChecks } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useAppSelector } from '@store/hooks';
import { makeStyles, radii, useTheme } from '@theme';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  useDevScroll,
} from '@ui';
import { competeApi } from '../../api/compete.api';
import { AppealSheet } from '../../components/AppealSheet';
import { tagStyle } from '../../components/tagStyle';
import { Timeline } from '../../components/Timeline';
import type { ContestResult, ResultProblem } from '../../models/compete.types';
import { selectCompete } from '../../store/compete.slice';

/** A finished contest (prototype `results`): rank, problem by problem, what's next, appeals. */
export function ContestResultsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const devScroll = useDevScroll();
  const contestId =
    (route.params as { contestId?: string } | undefined)?.contestId ?? '';
  const q = useAsyncData(() => competeApi.getResult(contestId), [contestId]);
  const [appealOpen, setAppealOpen] = useState(false);

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <Button
          label="My results"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={navigation.goBack}
          testID="results.back"
        />
      }
      testID="results.screen"
    >
      <ScrollView
        key={q.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={q.refreshing}
            onRefresh={q.refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {q.loading ? (
          <View style={styles.gap} testID="results.loading">
            <Skeleton width="70%" height={40} />
            <Skeleton width="50%" height={16} />
            <Skeleton height={115} radius={radii.lg} />
            <Skeleton height={220} radius={radii.lg} />
          </View>
        ) : q.failed || !q.data ? (
          <Card>
            <ErrorState
              title="Couldn't load your result"
              message={q.error}
              onRetry={q.retry}
              testID="results.error"
            />
          </Card>
        ) : (
          <Result
            result={q.data}
            onPractise={() =>
              navigation.navigate('Main', { screen: 'PracticeTab' })
            }
            onAppeal={() => setAppealOpen(true)}
          />
        )}
      </ScrollView>
      <AppealSheet
        open={appealOpen}
        contestId={contestId}
        options={q.data?.appealOptions ?? []}
        onClose={() => setAppealOpen(false)}
      />
    </Screen>
  );
}

function Result({
  result: r,
  onPractise,
  onAppeal,
}: {
  result: ContestResult;
  onPractise: () => void;
  onAppeal: () => void;
}) {
  const styles = useStyles();
  const appeals = useAppSelector(s => selectCompete(s).appeals);
  const sent = appeals.filter(a => a.startsWith(`${r.contestId}:`)).length;

  return (
    <View style={styles.blocks}>
      <View style={styles.hd}>
        <View style={styles.flex}>
          <Text
            variant="display"
            accessibilityRole="header"
            testID="results.headline"
          >
            {r.headline}
          </Text>
          <Text variant="body" color="textSecondary" style={styles.sub}>
            {r.subtitle}
          </Text>
        </View>
        <Chip
          label={r.final ? 'Final' : 'Not final yet'}
          tone={r.final ? 'success' : 'warning'}
          style={[tagStyle, styles.endTag]}
          testID="results.status"
        />
      </View>

      {r.stats.length ? (
        <View style={styles.blocks} testID="results.stats">
          {r.stats.map(s => (
            <Card
              key={s.label}
              accessible
              accessibilityLabel={`${s.label}: ${s.value}`}
            >
              <Text style={styles.stat}>{s.value}</Text>
              <Text variant="body" color="textSecondary">
                {s.label}
              </Text>
            </Card>
          ))}
        </View>
      ) : null}

      <Card testID="results.problems">
        <Text variant="cardTitle" style={styles.sec}>
          Problem by problem
        </Text>
        {r.problems.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No problem results yet"
            message="They appear once your submissions are checked."
            testID="results.problems.empty"
          />
        ) : (
          r.problems.map((p, i) => (
            <ProblemResult
              key={p.title}
              problem={p}
              index={i}
              last={i === r.problems.length - 1}
            />
          ))
        )}
        {r.weakNote ? (
          <View style={styles.help} testID="results.practise">
            <Text style={styles.helpText}>
              {`${r.weakNote} `}
              <Text
                variant="bodyStrong"
                color="secondary"
                onPress={onPractise}
                accessibilityRole="link"
                testID="results.practise.link"
              >
                Practise them now
              </Text>
            </Text>
          </View>
        ) : null}
      </Card>

      <Card testID="results.timeline">
        <Text variant="cardTitle" style={styles.tlTitle}>
          What happens next
        </Text>
        <Timeline steps={r.timeline} testID="results.timeline.steps" />
      </Card>

      <Card testID="results.appeal">
        <Text variant="cardTitle">Think something is wrong?</Text>
        {r.appealOptions.length ? (
          <>
            <Text variant="body" color="textSecondary" style={styles.appealP}>
              Tell us and a person will check within 2 working days.
            </Text>
            {sent ? (
              <Chip
                label={`${sent} appeal${
                  sent === 1 ? '' : 's'
                } sent · being checked`}
                tone="secondary"
                style={[tagStyle, styles.sent]}
                testID="results.appeal.sent"
              />
            ) : null}
            <Button
              label="Raise an appeal"
              variant="outline"
              onPress={onAppeal}
              testID="results.appeal.open"
            />
          </>
        ) : (
          <Text
            variant="body"
            color="textSecondary"
            style={styles.closed}
            testID="results.appeal.closed"
          >
            This result is final. The 7-day appeal window has closed.
          </Text>
        )}
      </Card>
    </View>
  );
}

function ProblemResult({
  problem: p,
  index,
  last,
}: {
  problem: ResultProblem;
  index: number;
  last: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const full = p.got >= p.max;
  const none = p.got === 0;
  const status = full ? 'Solved' : none ? 'Not solved' : 'Partly solved';
  return (
    <View
      style={[styles.lrow, !last && styles.divider]}
      accessible
      accessibilityLabel={`${p.title}, ${p.topic}. ${status}, ${p.got} of ${p.max} points`}
      testID={`results.problem.${index}`}
    >
      {full ? (
        <View style={[styles.st, styles.stS]}>
          <Check size={14} color={colors.onPrimary} strokeWidth={2} />
        </View>
      ) : none ? (
        <View style={[styles.st, styles.stU]} />
      ) : (
        <View style={[styles.st, styles.stA]}>
          <Text style={styles.stAText}>~</Text>
        </View>
      )}
      <View style={styles.flex}>
        <Text variant="bodyStrong">{p.title}</Text>
        <Text variant="caption" color="textSecondary">
          {p.topic}
        </Text>
      </View>
      <Text variant="bodyStrong">{`${p.got} / ${p.max}`}</Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xs,
    paddingBottom: t.space.xxl,
  },
  gap: { gap: t.space.md },
  blocks: { gap: 18 },
  hd: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginBottom: 4,
  },
  sub: { marginTop: 6 },
  endTag: { alignSelf: 'flex-end' },
  stat: {
    ...t.typography.stat,
    color: t.colors.textPrimary,
  },
  sec: { marginBottom: 14 },
  tlTitle: { marginBottom: 15 },
  // prototype .lrow: 14×4 padding, 14 gap, line between rows
  lrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  st: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stS: { backgroundColor: t.colors.success },
  stA: { backgroundColor: t.colors.warningSoft },
  stAText: {
    ...t.typography.captionStrong,
    color: t.colors.warningText,
  },
  stU: { borderWidth: 2, borderColor: t.colors.border },
  help: {
    marginTop: 11,
    paddingVertical: 2,
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.secondary,
  },
  helpText: { ...t.typography.bodyLarge, color: t.colors.textPrimary },
  appealP: { marginTop: 6, marginBottom: 12 },
  sent: { marginBottom: 12 },
  closed: { marginTop: 6 },
  flex: { flex: 1 },
}));
