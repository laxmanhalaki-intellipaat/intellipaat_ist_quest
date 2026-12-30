import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft, Award, Trophy } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, ProgressBar, Screen, SegmentedControl, Text } from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { BoardPanel } from '../../components/BoardPanel';
import { LedgerPanel } from '../../components/LedgerPanel';
import { LpTag } from '../../components/LpTag';

type Tab = 'board' | 'xp';
type Params = { tab?: Tab } | undefined;

/** Learn XP (web /quest/learn/leaderboard and /xp): rank, leaderboard, XP history, badges. */
export function LearnXpScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const params = useRoute().params as Params;
  const [tab, setTab] = useState<Tab>(params?.tab ?? 'board');
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params]);
  // rank and badges only: the panels load (and fail) on their own
  const home = useAsyncData(() => learnPathApi.home()).data;

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', { screen: 'LearnTab' });

  return (
    <Screen
      edges={[]}
      contentStyle={styles.content}
      topBar={
        <Button
          label="Learn"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={back}
          testID="learnXp.back"
        />
      }
      testID="learnXp"
    >
      <View style={styles.gap}>
        <Text variant="display" accessibilityRole="header">
          Learn XP
        </Text>
        {home?.rankLine ? (
          <View style={styles.rank} testID="learnXp.rank">
            <Trophy size={16} color={colors.primary} />
            <Text variant="bodyStrong" style={styles.flex}>
              {home.rankLine}
            </Text>
          </View>
        ) : null}

        <SegmentedControl
          segments={[
            { key: 'board', label: 'Leaderboard' },
            { key: 'xp', label: 'XP history' },
          ]}
          active={tab}
          onChange={setTab}
          fullWidth
          testID="learnXp.tabs"
        />
        {tab === 'board' ? <BoardPanel /> : <LedgerPanel />}

        {home && (home.badges.length > 0 || home.nextBadges.length > 0) ? (
          <Card testID="learnXp.badges">
            <Text variant="title" style={styles.mb}>
              Badges
            </Text>
            {home.badges.length > 0 ? (
              <View style={styles.badges}>
                {home.badges.map(b => (
                  <LpTag
                    key={b.name}
                    label={b.name}
                    icon={Award}
                    tone="or"
                    testID={`learnXp.badge.${b.name}`}
                  />
                ))}
              </View>
            ) : (
              <Text variant="body" color="textSecondary">
                No badges yet.
              </Text>
            )}
            {home.nextBadges.map(b => (
              <View
                key={b.name}
                style={styles.nextBadge}
                testID={`learnXp.nextBadge.${b.name}`}
              >
                <View style={styles.rowHead}>
                  <Text variant="bodyStrong" style={styles.flex}>
                    {`Next: ${b.name}`}
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {b.progressLabel}
                  </Text>
                </View>
                <ProgressBar value={b.progress} width="100%" tone="warning" />
              </View>
            ))}
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.md, paddingBottom: t.space.xxl },
  gap: { gap: 18 },
  flex: { flex: 1 },
  mb: { marginBottom: t.space.md },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    marginBottom: t.space.sm,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  nextBadge: { marginTop: t.space.lg },
  rank: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.xs,
  },
}));
