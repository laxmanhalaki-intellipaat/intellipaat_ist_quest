import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Info,
  ListOrdered,
} from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, radii, useTheme } from '@theme';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  PageTabs,
  Screen,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { LIVE_CONTEST_ID } from '../../__mocks__/compete.fixtures';
import { competeApi } from '../../api/compete.api';
import { StandingsTable } from '../../components/StandingsTable';
import { tagStyle } from '../../components/tagStyle';
import { useCountdown } from '../../hooks/useCountdown';
import type { ContestRoom, RoomProblem } from '../../models/compete.types';
import { clockLabel, formatClock } from '../../utils/compete';

type Tab = 'problems' | 'standings';

/** Live contest (prototype `room`): countdown, problems → Code Lab, standings. */
export function ContestRoomScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const devScroll = useDevScroll();
  const contestId =
    (route.params as { contestId?: string } | undefined)?.contestId ??
    LIVE_CONTEST_ID;
  const q = useAsyncData(() => competeApi.getRoom(contestId), [contestId]);
  const [tab, setTab] = useState<Tab>('problems');

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <Button
          label="Compete"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={navigation.goBack}
          testID="room.back"
        />
      }
      testID="room.screen"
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
          <View style={styles.gap} testID="room.loading">
            <Skeleton height={200} radius={radii.lg} />
            <Skeleton height={40} width={200} />
            <Skeleton height={71} radius={14} />
            <Skeleton height={71} radius={14} />
          </View>
        ) : q.failed || !q.data ? (
          <Card>
            <ErrorState
              title="Couldn't open the contest room"
              message={q.error}
              onRetry={q.retry}
              testID="room.error"
            />
          </Card>
        ) : (
          <Room
            room={q.data}
            tab={tab}
            onTab={setTab}
            onOpenProblem={p =>
              navigation.navigate('CodeLab', {
                problemId: p.problemId,
                mode: 'contest',
                contestId,
              })
            }
          />
        )}
      </ScrollView>
    </Screen>
  );
}

function Room({
  room,
  tab,
  onTab,
  onOpenProblem,
}: {
  room: ContestRoom;
  tab: Tab;
  onTab: (t: Tab) => void;
  onOpenProblem: (p: RoomProblem) => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const left = useCountdown(room.secondsLeft);
  const [ruleOpen, setRuleOpen] = useState(false);
  const solved = room.problems.filter(p => p.state === 'solved').length;
  const letters = room.problems.map(p => p.letter);
  const ended = left === 0;

  return (
    <>
      <Card testID="room.hero">
        <View style={styles.heroRow}>
          <View style={styles.flex}>
            {ended ? (
              <Chip label="Ended" style={tagStyle} />
            ) : (
              <View style={[styles.live, tagStyle]}>
                <View style={styles.dot} />
                <Text variant="chip" color="dangerText">
                  Live
                </Text>
              </View>
            )}
            <Text
              variant="display"
              accessibilityRole="header"
              style={styles.h1}
            >
              {room.title}
            </Text>
            <Text variant="body" color="textSecondary" testID="room.team">
              {`${room.team} · ${room.members.join(', ')}`}
            </Text>
          </View>
          <View accessible accessibilityLabel={clockLabel(left)}>
            <Text variant="caption" color="textSecondary" style={styles.right}>
              Time left
            </Text>
            <Text style={styles.clock} testID="room.clock">
              {formatClock(left, true)}
            </Text>
          </View>
        </View>
        <View style={styles.help} testID="room.rule">
          <Text style={styles.helpText}>
            {`${room.ruleSummary} `}
            <Text
              onPress={() => setRuleOpen(o => !o)}
              accessibilityRole="button"
              accessibilityLabel="How ranking works"
              testID="room.rule.tip"
            >
              <Info size={16} color={colors.secondary} strokeWidth={2} />
            </Text>
          </Text>
          {ruleOpen ? (
            <Text variant="caption" color="textSecondary" style={styles.tip}>
              {room.rule}
            </Text>
          ) : null}
        </View>
      </Card>

      <View style={styles.tabs}>
        <PageTabs
          tabs={[
            { key: 'problems', label: 'Problems' },
            { key: 'standings', label: 'Full standings' },
          ]}
          active={tab}
          onChange={onTab}
          testID="room.tabs"
        />
      </View>

      {tab === 'problems' ? (
        <View style={styles.split}>
          <Card testID="room.problems">
            <View style={styles.sec} testID="room.problems.header">
              <Text variant="headline" style={styles.flex}>
                Problems
              </Text>
              <Text variant="body" color="textSecondary">
                {`${solved} solved`}
              </Text>
            </View>
            {room.problems.length === 0 ? (
              <EmptyState
                icon={ListOrdered}
                title="Problems not released yet"
                message="They appear here when the contest starts."
                testID="room.problems.empty"
              />
            ) : (
              room.problems.map(p => (
                <ProblemRow
                  key={p.letter}
                  problem={p}
                  disabled={ended}
                  onPress={() => onOpenProblem(p)}
                />
              ))
            )}
          </Card>
          <Card testID="room.scoreboard">
            <View style={styles.sec}>
              <Text variant="cardTitle" style={styles.flex}>
                Scoreboard
              </Text>
              {room.scoreboardPaused ? (
                <Chip label="Paused" tone="warning" style={tagStyle} />
              ) : null}
            </View>
            {room.scoreboardPaused ? (
              <Text
                variant="caption"
                color="textSecondary"
                style={styles.paused}
              >
                Updates are hidden in the last hour to keep the finish exciting.
                Final results come after review.
              </Text>
            ) : null}
            <StandingsTable
              rows={room.standings.slice(0, 6)}
              testID="room.board"
            />
          </Card>
        </View>
      ) : (
        <Card clip style={styles.split} testID="room.standings">
          {room.standings.length === 0 ? (
            <EmptyState
              icon={ListOrdered}
              title="No standings yet"
              message="Standings appear after the first submission."
              testID="room.standings.empty"
            />
          ) : (
            <>
              <StandingsTable
                rows={room.standings}
                letters={letters}
                testID="room.standings.table"
              />
              <View style={styles.legend}>
                <Legend tone="success" text="Solved at minute (+wrong tries)" />
                <Legend tone="danger" text="Tried, not solved" />
                <Legend tone="warning" text="Submitted after the freeze" />
                <Text variant="caption" color="textSecondary">
                  {room.freezeNote}
                </Text>
              </View>
            </>
          )}
        </Card>
      )}
    </>
  );
}

function ProblemRow({
  problem: p,
  disabled,
  onPress,
}: {
  problem: RoomProblem;
  disabled: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      style={styles.pb}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={`Problem ${p.letter}, ${p.title}. ${p.detail}`}
      testID={`room.problem.${p.letter}`}
    >
      <View
        style={[
          styles.lt,
          p.state === 'solved' && styles.ltOk,
          p.state === 'tried' && styles.ltNo,
        ]}
      >
        {p.state === 'solved' ? (
          <Check size={16} color={colors.onPrimary} strokeWidth={2} />
        ) : (
          <Text
            variant="cardTitle"
            color={p.state === 'tried' ? 'dangerText' : 'textPrimary'}
          >
            {p.letter}
          </Text>
        )}
      </View>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{p.title}</Text>
        <Text variant="caption" color="textSecondary">
          {p.detail}
        </Text>
      </View>
      <ChevronRight size={20} color={colors.textPrimary} strokeWidth={2} />
    </Touchable>
  );
}

function Legend({
  tone,
  text,
}: {
  tone: 'success' | 'danger' | 'warning';
  text: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, styles[tone]]} />
      <Text variant="caption" color="textSecondary">
        {text}
      </Text>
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
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: t.radii.pill,
    backgroundColor: t.colors.dangerSoft,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.dangerText,
  },
  h1: { marginTop: 8 },
  right: { textAlign: 'right' },
  clock: {
    ...t.typography.countdown,
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  // prototype .help (plain pass): 3px purple rule on the left, 15/22.5 text
  help: {
    marginTop: t.space.lg,
    paddingVertical: 2,
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.secondary,
  },
  helpText: { ...t.typography.bodyLarge, color: t.colors.textPrimary },
  tip: { marginTop: t.space.sm },
  tabs: { marginTop: 18, marginBottom: 20 },
  split: { gap: 18 },
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  paused: { marginTop: -6, marginBottom: 10 },
  // prototype .pb: bordered row, r14, 14 padding, 10 apart
  pb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: t.layout.hairline,
    borderColor: t.colors.border,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: t.colors.surface,
  },
  lt: {
    width: 40,
    height: 40,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ltOk: { backgroundColor: t.colors.success },
  ltNo: { backgroundColor: t.colors.dangerSoft },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    paddingHorizontal: t.layout.cardPaddingX,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  success: { backgroundColor: t.colors.successSoft },
  danger: { backgroundColor: t.colors.dangerSoft },
  warning: { backgroundColor: t.colors.warningSoft },
  flex: { flex: 1 },
}));
