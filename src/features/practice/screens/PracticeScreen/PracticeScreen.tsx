import React, { useEffect, useMemo, useState } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Bookmark, Search } from 'lucide-react-native';
import { RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useAppDispatch } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  PageTabs,
  Screen,
  Skeleton,
  Text,
  useDevScroll,
} from '@ui';
import { ProblemRow } from '../../components/ProblemRow';
import { ChoiceChips, Empty, Help } from '../../components/Proto';
import { QuestCard } from '../../components/QuestCard';
import { RecommendationCard } from '../../components/RecommendationCard';
import { StreakCalendar } from '../../components/StreakCalendar';
import { usePractice } from '../../hooks/usePractice';
import type {
  Difficulty,
  PracticeOverview,
  Pick,
  PracticeTabKey,
  Problem,
} from '../../models/practice.types';
import { filtersChanged, filtersCleared } from '../../store/practice.slice';
import { filterProblems, skillChips } from '../../utils/problems';

const LEVEL_CHIPS: { key: Difficulty | ''; label: string }[] = [
  { key: '', label: 'Any level' },
  { key: 'Easy', label: 'Easy' },
  { key: 'Medium', label: 'Medium' },
  { key: 'Hard', label: 'Hard' },
];

type PracticeRoute = RouteProp<
  Record<'PracticeTab', { tab?: PracticeTabKey } | undefined>,
  'PracticeTab'
>;

/**
 * Practice tab (prototype `practice`): suggested problems, the full catalogue
 * with search and filters, daily quests with the streak calendar, and the
 * problems saved for later.
 */
export function PracticeScreen() {
  const styles = useStyles();
  const route = useRoute<PracticeRoute>();
  const { colors } = useTheme();
  const devScroll = useDevScroll();
  const p = usePractice();
  const [tab, setTab] = useState<PracticeTabKey>(route.params?.tab ?? 'for');

  const routeTab = route.params?.tab;
  useEffect(() => {
    if (routeTab) setTab(routeTab);
  }, [routeTab]);

  let body;
  if (p.loading) {
    body = (
      <View style={styles.grid} testID="practice.loading">
        <Skeleton height={40} width={330} radius={10} />
        <Skeleton height={250} radius={10} />
        <Skeleton height={250} radius={10} />
      </View>
    );
  } else if (p.failed || !p.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load practice"
          message={p.error ?? 'Check your connection and try again.'}
          onRetry={p.retry}
          testID="practice.error"
        />
      </Card>
    );
  } else {
    const d = p.data;
    // web: open quests that are not missed or expired
    const badge = d.openQuestCount;
    body = (
      <>
        <View style={styles.tabs}>
          <PageTabs
            tabs={[
              { key: 'for', label: 'For you' },
              { key: 'all', label: 'All problems' },
              { key: 'quests', label: 'Daily quests', count: badge },
              { key: 'saved', label: 'Saved' },
            ]}
            active={tab}
            onChange={setTab}
            testID="practice.tabs"
          />
        </View>
        {tab === 'for' ? (
          <ForYou data={d} p={p} onQuests={() => setTab('quests')} />
        ) : null}
        {tab === 'all' ? <AllProblems data={d} p={p} /> : null}
        {tab === 'quests' ? <Quests data={d} p={p} /> : null}
        {tab === 'saved' ? <Saved data={d} p={p} /> : null}
      </>
    );
  }

  return (
    <Screen
      edges={[]}
      scroll={false}
      contentStyle={styles.screen}
      testID="practice.practice.screen"
    >
      <ScrollView
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          p.data ? (
            <RefreshControl
              refreshing={p.refreshing}
              onRefresh={p.refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
      >
        <View style={styles.hd}>
          <Text variant="display" accessibilityRole="header">
            Practice
          </Text>
          <Text color="textSecondary">
            Pick a problem, write code, and check it. Every accepted answer
            builds your skills and streak.
          </Text>
        </View>
        {body}
      </ScrollView>
    </Screen>
  );
}

type TabProps = { data: PracticeOverview; p: ReturnType<typeof usePractice> };

function ProblemList({
  problems,
  p,
}: {
  problems: Problem[];
  p: TabProps['p'];
}) {
  return (
    <View>
      {problems.map((x, i) => (
        <ProblemRow
          key={x.id}
          problem={x}
          saved={Boolean(p.bookmarks[x.id])}
          onOpen={() => p.openProblem(x.id)}
          onToggleSave={() => p.bookmark(x.id)}
          divider={i < problems.length - 1}
        />
      ))}
    </View>
  );
}

/** "For you": the web's cards, then up to 5 problems tried but not solved. */
function ForYou({ data, p, onQuests }: TabProps & { onQuests: () => void }) {
  const styles = useStyles();
  const unfinished = data.problems
    .filter(x => x.status === 'tried')
    .slice(0, 5);
  const open = (pick: Pick) => {
    const a = pick.action;
    if (a.kind === 'quest') return onQuests();
    if (a.kind === 'problem') return p.openProblem(a.problemId);
    // no assignment screen on the phone: its next unsolved problem
    if (a.problemId) return p.openProblem(a.problemId, a.assignmentId);
  };
  return (
    <View testID="practice.for">
      <View style={[styles.grid, styles.recs]}>
        {data.picks.map(pick => (
          <RecommendationCard
            key={pick.key}
            pick={pick}
            onOpen={() => open(pick)}
          />
        ))}
      </View>
      <Card>
        <Text variant="title" style={styles.sec}>
          Pick up where you stopped
        </Text>
        {unfinished.length ? (
          <ProblemList problems={unfinished} p={p} />
        ) : (
          <NoResults onClear={undefined} />
        )}
      </Card>
    </View>
  );
}

function NoResults({ onClear }: { onClear?: () => void }) {
  const styles = useStyles();
  return (
    <Empty
      icon={Search}
      iconSize={28}
      title="No problems found"
      message="Try a different word or clear the filters."
      testID="practice.all.empty"
    >
      {onClear ? (
        <View style={styles.clear}>
          <Button
            label="Clear filters"
            variant="outline"
            size="sm"
            onPress={onClear}
            testID="practice.clear"
          />
        </View>
      ) : null}
    </Empty>
  );
}

function AllProblems({ data, p }: TabProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const f = p.filters;
  const list = useMemo(
    () => filterProblems(data.problems, f),
    [data.problems, f],
  );
  const skills = useMemo(() => skillChips(data.problems), [data.problems]);
  return (
    <Card testID="practice.all">
      <View style={styles.srch}>
        <Search size={20} color={colors.textSecondary} />
        <TextInput
          value={f.query}
          onChangeText={query => dispatch(filtersChanged({ query }))}
          placeholder="Search problems or topics"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search problems"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.srchInput}
          testID="practice.search"
        />
      </View>
      <View style={styles.filters}>
        <ChoiceChips
          options={LEVEL_CHIPS}
          active={f.difficulty}
          onChange={difficulty => dispatch(filtersChanged({ difficulty }))}
          testID="practice.filter.level"
        />
        <ChoiceChips
          options={skills}
          active={f.skill}
          onChange={skill => dispatch(filtersChanged({ skill }))}
          testID="practice.filter.skill"
        />
      </View>
      <View testID="practice.list">
        {list.length ? (
          <ProblemList problems={list} p={p} />
        ) : (
          <NoResults onClear={() => dispatch(filtersCleared())} />
        )}
      </View>
    </Card>
  );
}

function Quests({ data, p }: TabProps) {
  const styles = useStyles();
  return (
    <View testID="practice.quests">
      <View style={styles.mb18}>
        <StreakCalendar calendar={data.calendar} />
      </View>
      <Help style={styles.mb18}>
        Quests are short challenges. Finish them with accepted answers to earn
        XP. Test runs do not count.
      </Help>
      <View style={styles.grid}>
        {data.quests.map(q => (
          <QuestCard
            key={q.id}
            quest={q}
            onOpen={() => p.openQuest(q.id, q.problemId)}
          />
        ))}
      </View>
    </View>
  );
}

function Saved({ data, p }: TabProps) {
  const saved = data.problems.filter(x => p.bookmarks[x.id]);
  return (
    <Card testID="practice.saved">
      {saved.length ? (
        <ProblemList problems={saved} p={p} />
      ) : (
        <Empty
          icon={Bookmark}
          title="Nothing saved yet"
          message="Tap the bookmark on any problem to keep it here for later."
          testID="practice.saved.empty"
        />
      )}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xl,
    paddingBottom: 48,
  },
  hd: { gap: 6, marginBottom: 22 },
  tabs: { marginBottom: 20 },
  sec: { marginBottom: 14 },
  grid: { gap: 18 },
  recs: { marginBottom: 22 },
  mb18: { marginBottom: 18 },
  srch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 14,
    backgroundColor: t.colors.surface,
    marginBottom: 14,
  },
  srchInput: {
    flex: 1,
    ...t.typography.bodyLarge,
    color: t.colors.textPrimary,
    paddingVertical: 0,
  },
  filters: { gap: 16, marginBottom: 6 },
  clear: { marginTop: 12, alignItems: 'center' },
}));
