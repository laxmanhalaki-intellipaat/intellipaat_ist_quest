import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Bookmark, Search } from 'lucide-react-native';
import { RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useAppDispatch } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  PageTabs,
  Screen,
  SelectField,
  Skeleton,
  Text,
  useDevScroll,
} from '@ui';
import { practiceApi } from '../../api/practice.api';
import { ProblemRow } from '../../components/ProblemRow';
import { ChoiceChips, Empty, Help } from '../../components/Proto';
import { QuestCard } from '../../components/QuestCard';
import { RecommendationCard } from '../../components/RecommendationCard';
import { StreakCalendar } from '../../components/StreakCalendar';
import { usePractice } from '../../hooks/usePractice';
import { useProblemOrder } from '../../hooks/useProblemOrder';
import type {
  Difficulty,
  PracticeOverview,
  Pick,
  PracticeTabKey,
  Problem,
  ProblemSort,
} from '../../models/practice.types';
import { filtersChanged, filtersCleared } from '../../store/practice.slice';
import { filterProblems } from '../../utils/problems';
import { AssignmentsTab } from './AssignmentsTab';
import { SubmissionsTab } from './SubmissionsTab';
import { TopicsTab } from './TopicsTab';

const LEVEL_CHIPS: { key: Difficulty | ''; label: string }[] = [
  { key: '', label: 'Any level' },
  { key: 'Easy', label: 'Easy' },
  { key: 'Medium', label: 'Medium' },
  { key: 'Hard', label: 'Hard' },
];

/** The web's "Sort by" options. */
const SORTS: { key: ProblemSort; label: string }[] = [
  { key: '', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
  { key: 'easiest', label: 'Easiest first' },
  { key: 'hardest', label: 'Hardest first' },
  { key: 'title', label: 'Name A to Z' },
];

/** The web's line under the title; most tabs share the first one. */
const INTRO =
  'Pick a problem, write code, and check it. Every accepted answer builds your skills and streak.';
const INTROS: Partial<Record<PracticeTabKey, string>> = {
  topics: 'Pick a topic and practise its problems in any order',
  assignments: 'Assignments from your faculty',
};

type PracticeRoute = RouteProp<
  Record<'PracticeTab', { tab?: PracticeTabKey; skillId?: string } | undefined>,
  'PracticeTab'
>;

/**
 * Practice tab (prototype `practice`): suggested problems, the full catalogue
 * with search and filters, topics, assignments, daily quests with the streak
 * calendar, the problems saved for later, and the student's submissions.
 */
export function PracticeScreen() {
  const styles = useStyles();
  const route = useRoute<PracticeRoute>();
  const { colors } = useTheme();
  const devScroll = useDevScroll();
  const dispatch = useAppDispatch();
  const p = usePractice();
  const [tab, setTab] = useState<PracticeTabKey>(route.params?.tab ?? 'for');

  // pull to refresh also reloads the open tab, when it loads its own data
  const tabRefresh = useRef<(() => Promise<void>) | null>(null);
  const refresh = () => {
    p.refresh();
    tabRefresh.current?.();
  };

  // Keyed on the params object, not the tab name: each link makes a new one, so
  // the same link works again after the student has switched tabs here.
  const { params } = route;
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
    // Learn → "Practice problems for this skill"
    if (params?.skillId) dispatch(filtersChanged({ skillId: params.skillId }));
  }, [params, dispatch]);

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
              { key: 'topics', label: 'Topics' },
              { key: 'assignments', label: 'Assignments' },
              { key: 'quests', label: 'Daily quests', count: badge },
              { key: 'saved', label: 'Saved' },
              { key: 'submissions', label: 'My submissions' },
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
        {tab === 'topics' ? <TopicsTab tabRefresh={tabRefresh} /> : null}
        {tab === 'assignments' ? (
          <AssignmentsTab tabRefresh={tabRefresh} />
        ) : null}
        {tab === 'quests' ? <Quests data={d} p={p} /> : null}
        {tab === 'saved' ? <Saved data={d} p={p} /> : null}
        {tab === 'submissions' ? (
          <SubmissionsTab tabRefresh={tabRefresh} />
        ) : null}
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
              onRefresh={refresh}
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
          <Text color="textSecondary">{INTROS[tab] ?? INTRO}</Text>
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
    return p.openAssignment(a.assignmentId);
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
  // without paths there is no Skill filter, as on the web
  const skills = useAsyncData(practiceApi.getSkills).data ?? [];
  // a saved choice counts only while that path is still offered
  const skillId = skills.some(s => s.id === f.skillId) ? f.skillId : '';
  const order = useProblemOrder(skillId, f.sort, data.problems);
  const list = useMemo(
    () => filterProblems(data.problems, f, order.ids),
    [data.problems, f, order.ids],
  );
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
        <View style={styles.selects}>
          {skills.length ? (
            <View style={styles.select}>
              <SelectField
                label="Skill"
                options={[
                  { key: '', label: 'Any skill' },
                  ...skills.map(s => ({ key: s.id, label: s.name })),
                ]}
                value={skillId}
                onChange={key => dispatch(filtersChanged({ skillId: key }))}
                testID="practice.filter.skill"
              />
            </View>
          ) : null}
          <View style={styles.select}>
            <SelectField
              label="Sort by"
              options={SORTS}
              value={f.sort}
              onChange={sort => dispatch(filtersChanged({ sort }))}
              testID="practice.filter.sort"
            />
          </View>
        </View>
      </View>
      <View testID="practice.list">
        {order.loading ? (
          <View style={styles.rows} testID="practice.list.loading">
            {[0, 1, 2].map(i => (
              <Skeleton key={i} height={52} radius={10} />
            ))}
          </View>
        ) : order.error ? (
          <ErrorState
            title="Couldn't load these problems"
            message={order.error}
            onRetry={order.retry}
            testID="practice.list.error"
          />
        ) : list.length ? (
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
          <QuestCard key={q.id} quest={q} onOpen={() => p.openQuest(q.id)} />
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
  selects: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  select: { flex: 1 },
  rows: { gap: 12, marginTop: 10 },
  clear: { marginTop: 12, alignItems: 'center' },
}));
