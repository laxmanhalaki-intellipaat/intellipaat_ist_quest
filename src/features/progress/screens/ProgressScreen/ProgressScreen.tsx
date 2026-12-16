import React, { useEffect, useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ShieldCheck, Sparkles } from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import {
  ErrorState,
  PageTabs,
  Screen,
  Skeleton,
  Text,
  useDevScroll,
} from '@ui';
import { progressApi } from '../../api/progress.api';
import { AppealsPanel } from '../../components/AppealsPanel';
import { BadgeGrid } from '../../components/BadgeGrid';
import { LeaderboardPanel } from '../../components/LeaderboardPanel';
import { OverviewPanel } from '../../components/OverviewPanel';
import { PassportPanel } from '../../components/PassportPanel';
import { PButton } from '../../components/proto';
import { StatTiles } from '../../components/StatTiles';
import { TabBody } from '../../components/TabBody';
import { XpPanel } from '../../components/XpPanel';

type Tab = 'overview' | 'passport' | 'badges' | 'board' | 'xp' | 'appeals';
/** Mirrors MainTabParamList['ProgressTab'] (features don't import from app/); 'passport' isn't routable yet. */
type ProgressRoute = RouteProp<
  Record<'ProgressTab', { tab?: Tab } | undefined>,
  'ProgressTab'
>;

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'passport', label: 'Passport' },
  { key: 'badges', label: 'Badges' },
  { key: 'board', label: 'Leaderboard' },
  { key: 'xp', label: 'XP history' },
  { key: 'appeals', label: 'Appeals' },
];

/** Progress tab (prototype `progress`): stats, then Overview / Passport / Badges / Leaderboard / XP history / Appeals. */
export function ProgressScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const devScroll = useDevScroll();
  const navigation = useNavigation();
  const asked = useRoute<ProgressRoute>().params?.tab;
  const [tab, setTab] = useState<Tab>(asked ?? 'overview');
  const overview = useAsyncData(() => progressApi.overview());

  // Deep links / other screens can open a given tab.
  useEffect(() => {
    if (asked) setTab(asked);
  }, [asked]);

  const openPassport = () => navigation.navigate('Passport');
  const openAchievement = (achievementId: string) =>
    navigation.navigate('PassportAchievement', { achievementId });

  const needsOverview = (render: () => React.ReactNode) =>
    overview.failed ? (
      <ErrorState
        title="Couldn't load your progress"
        message={overview.error}
        onRetry={overview.retry}
      />
    ) : overview.data ? (
      render()
    ) : (
      <Skeleton height={220} radius={10} />
    );

  return (
    <Screen
      edges={[]}
      scroll={false}
      contentStyle={styles.screen}
      testID="progress.screen"
    >
      <ScrollView
        // dev screenshots only: remount once data arrives so the start offset isn't clamped
        key={devScroll.contentOffset && overview.data ? 'ready' : 'loading'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={overview.refreshing}
            onRefresh={overview.refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* prototype .hd: title + intro on the left, button bottom-right */}
        <View style={styles.hd}>
          <View style={styles.sp}>
            <Text variant="display" accessibilityRole="header">
              Progress
            </Text>
            <Text color="textSecondary">
              Everything you have achieved. Verified results go to your IST
              Passport automatically.
            </Text>
          </View>
          <PButton
            label="Open Passport"
            icon={ShieldCheck}
            onPress={openPassport}
            style={styles.end}
            testID="progress.openPassport"
          />
        </View>
        {overview.loading ? (
          <View style={styles.gap} testID="progress.loading">
            <Skeleton height={86} radius={10} />
            <Skeleton height={86} radius={10} />
          </View>
        ) : overview.data ? (
          <StatTiles stats={overview.data.stats} />
        ) : null}

        <PageTabs
          tabs={TABS}
          active={tab}
          onChange={setTab}
          testID="progress.tabs"
        />

        {tab === 'overview'
          ? needsOverview(() => (
              <View style={styles.gap} testID="progress.overview">
                <OverviewPanel
                  data={overview.data!}
                  onOpenAchievement={openAchievement}
                />
              </View>
            ))
          : null}
        {tab === 'passport'
          ? needsOverview(() => (
              <View style={styles.gap} testID="progress.passport">
                <PassportPanel
                  data={overview.data!}
                  onOpenPassport={openPassport}
                  onOpenAchievement={openAchievement}
                  onPractise={() =>
                    navigation.navigate('Main', { screen: 'PracticeTab' })
                  }
                />
              </View>
            ))
          : null}
        {tab === 'badges' ? <BadgesTab /> : null}
        {tab === 'board' ? <LeaderboardPanel /> : null}
        {tab === 'xp' ? <XpPanel /> : null}
        {tab === 'appeals' ? <AppealsPanel /> : null}
      </ScrollView>
    </Screen>
  );
}

function BadgesTab() {
  const badges = useAsyncData(() => progressApi.badges());
  return (
    <TabBody
      state={badges}
      isEmpty={b => b.length === 0}
      empty={{
        icon: Sparkles,
        title: 'No badges yet',
        message: 'Solve your first problem to earn First Code.',
      }}
      errorTitle="Couldn't load your badges"
      testID="progress.badges"
    >
      {b => <BadgeGrid badges={b} />}
    </TabBody>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xl,
    paddingBottom: 48,
    gap: 20,
  },
  hd: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  sp: { flex: 1, gap: 6 },
  end: { alignSelf: 'flex-end' },
  gap: { gap: 18 },
}));
