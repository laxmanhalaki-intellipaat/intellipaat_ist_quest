import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Check, ChevronRight, Info, ListOrdered } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, radii, useTheme } from '@theme';
import {
  Card,
  EmptyState,
  ErrorState,
  HeaderBar,
  PageTabs,
  Screen,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { LIVE_CONTEST_ID } from '../../__mocks__/compete.fixtures';
import { competeApi } from '../../api/compete.api';
import { ContestHero } from '../../components/ContestHero';
import { StandingsTable } from '../../components/StandingsTable';
import { useCountdown } from '../../hooks/useCountdown';
import type { ContestRoom, RoomProblem } from '../../models/compete.types';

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
      header={
        <HeaderBar
          variant="page"
          title="Contest room"
          onBack={navigation.goBack}
          testID="room.header"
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
            <Skeleton height={40} radius={10} />
            <Skeleton height={72} radius={radii.lg} />
            <Skeleton height={72} radius={radii.lg} />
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
  const ended = left === 0;

  return (
    <>
      <Card testID="room.hero">
        <ContestHero
          title={room.title}
          subtitle={[room.team, room.members.join(', ')]
            .filter(Boolean)
            .join(' · ')}
          secondsLeft={left}
          testID="room"
        />
        <View style={styles.help} testID="room.rule">
          <Text variant="body" color="textSecondary">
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
            { key: 'standings', label: 'Standings' },
          ]}
          active={tab}
          onChange={onTab}
          fill
          testID="room.tabs"
        />
      </View>

      {tab === 'problems' ? (
        room.problems.length === 0 ? (
          <Card>
            <EmptyState
              icon={ListOrdered}
              title="Problems not released yet"
              message="They appear here when the contest starts."
              testID="room.problems.empty"
            />
          </Card>
        ) : (
          <View style={styles.gap} testID="room.problems">
            {room.problems.map(p => (
              <ProblemRow
                key={p.letter}
                problem={p}
                disabled={ended}
                onPress={() => onOpenProblem(p)}
              />
            ))}
          </View>
        )
      ) : (
        <Card testID="room.standings">
          {room.standings.length === 0 ? (
            <EmptyState
              icon={ListOrdered}
              title="No standings yet"
              message="Standings appear after the first submission."
              testID="room.standings.empty"
            />
          ) : (
            <StandingsTable
              rows={room.standings}
              note={room.freezeNote}
              testID="room.standings.table"
            />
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
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={`Problem ${p.letter}, ${p.title}. ${p.detail}`}
      testID={`room.problem.${p.letter}`}
    >
      <Card style={styles.pb}>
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
              color={p.state === 'tried' ? 'dangerText' : 'textSecondary'}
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
      </Card>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.lg,
    paddingBottom: t.space.xxl,
  },
  gap: { gap: t.space.md },
  // 3px purple rule on the left
  help: {
    marginTop: t.space.md,
    paddingVertical: 2,
    paddingLeft: t.space.md,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.secondary,
  },
  tip: { marginTop: t.space.sm },
  tabs: { marginTop: t.space.lg, marginBottom: t.space.md },
  pb: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  flex: { flex: 1 },
}));
