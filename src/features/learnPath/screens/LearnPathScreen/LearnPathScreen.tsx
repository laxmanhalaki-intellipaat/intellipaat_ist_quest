import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Gift,
  Lock,
  Play,
  Trophy,
} from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openWebApp } from '@services/links/webApp';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  ProgressBar,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { learnPathApi, webLearnUrl } from '../../api/learnPath.api';
import { exerciseMeta } from '../../api/learnPath.mappers';
import { BoardPanel } from '../../components/BoardPanel';
import { LearnXpCard } from '../../components/LearnXpCard';
import { LedgerPanel } from '../../components/LedgerPanel';
import { LpTag } from '../../components/LpTag';
import type { LpSubjectRow } from '../../models/learnPath.types';

type Params = { pathId?: number } | undefined;
type Tab = 'board' | 'xp';

/**
 * Learning path (web "Learn" → LearnPath courses, /lp/*): Learn XP and level,
 * the next exercise, the current subject, the path's subjects in order,
 * badges, then the leaderboard and the XP history.
 */
export function LearnPathScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const [pathId, setPathId] = useState<number | null>(
    (route.params as Params)?.pathId ?? null,
  );
  const [tab, setTab] = useState<Tab>('board');
  const q = useAsyncData(() => learnPathApi.path(pathId), [pathId]);

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', { screen: 'LearnTab' });
  const openExercise = (id: number) =>
    navigation.navigate('LearnExercise', {
      exerciseId: String(id),
      pathId: q.data?.journey.path.id ?? pathId ?? undefined,
    });
  const openSubject = (s: LpSubjectRow) =>
    navigation.navigate('Main', {
      screen: 'LearnTab',
      params: {
        screen: 'LearnSubject',
        params: {
          subjectId: String(s.id),
          pathId: q.data?.journey.path.id ?? pathId ?? undefined,
        },
      },
    });

  let body;
  if (q.loading) {
    body = (
      <View style={styles.gap} testID="learnPath.loading">
        <Skeleton height={60} radius={12} />
        <Skeleton height={150} radius={16} />
        <Skeleton height={120} radius={16} />
        <Skeleton height={220} radius={16} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your learning path"
          message={q.error}
          onRetry={q.retry}
          testID="learnPath.error"
        />
      </Card>
    );
  } else {
    const { home, journey, paths } = q.data;
    const cs = home.currentSubject;
    const csInPath = cs && cs.pathId === journey.path.id;
    body = (
      <View style={styles.gap}>
        <View>
          <Text variant="display" accessibilityRole="header">
            {journey.path.name}
          </Text>
          {journey.path.description ? (
            <Text variant="body" color="textSecondary" style={styles.intro}>
              {journey.path.description}
            </Text>
          ) : null}
        </View>

        {paths.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            testID="learnPath.paths"
          >
            {paths.map(p => {
              const on = p.id === journey.path.id;
              return (
                <Touchable
                  key={p.id}
                  onPress={() => setPathId(p.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  feedback="none"
                  style={[styles.chip, on && styles.chipOn]}
                  testID={`learnPath.path.${p.id}`}
                >
                  <Text variant="label" color={on ? 'primary' : 'textBody'}>
                    {p.name}
                  </Text>
                </Touchable>
              );
            })}
          </ScrollView>
        ) : null}

        {home.comeback ? (
          <Card style={styles.comeback} testID="learnPath.comeback">
            <Gift size={20} color={colors.success} />
            <View style={styles.flex}>
              <Text variant="bodyStrong">
                {home.comeback.xp
                  ? `Welcome back! A comeback bonus of ${home.comeback.xp} XP is waiting.`
                  : 'Welcome back! A comeback bonus is waiting.'}
              </Text>
              <Text variant="caption" color="textSecondary">
                Claim it on the IST website.
              </Text>
            </View>
            <Button
              label="Open"
              size="sm"
              variant="outline"
              onPress={() => openWebApp(webLearnUrl())}
              testID="learnPath.comeback.open"
            />
          </Card>
        ) : null}

        <LearnXpCard home={home} />

        {home.next ? (
          <Card style={styles.next} testID="learnPath.next">
            <View style={styles.flex}>
              <Text variant="caption" color="textSecondary">
                Continue where you left off
              </Text>
              <Text variant="subtitle" testID="learnPath.next.title">
                {home.next.title}
              </Text>
              <Text variant="caption" color="textSecondary">
                {exerciseMeta(home.next.minutes, home.next.xp)}
              </Text>
            </View>
            <Button
              label="Continue"
              icon={Play}
              size="sm"
              onPress={() => home.next && openExercise(home.next.id)}
              testID="learnPath.continue"
            />
          </Card>
        ) : null}

        {cs && csInPath ? (
          <Card testID="learnPath.current">
            <View style={styles.rowHead}>
              <Text variant="title" style={styles.flex}>
                {cs.name}
              </Text>
              <Text variant="captionStrong" color="textSecondary">
                {`${cs.completed} of ${cs.total} done`}
              </Text>
            </View>
            <ProgressBar
              value={cs.progress}
              width="100%"
              tone="secondary"
              accessibilityLabel={`${cs.name}: ${cs.completed} of ${cs.total} done`}
            />
            <View style={styles.diffs}>
              {cs.difficulties.map(d => (
                <View
                  key={d.key}
                  style={styles.diff}
                  testID={`learnPath.diff.${d.key}`}
                >
                  <Text variant="body" style={styles.flex}>
                    {d.name}
                  </Text>
                  <Text variant="bodyStrong" color="textSecondary">
                    {`${d.completed} / ${d.total}`}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        <Card clip testID="learnPath.subjects">
          <Text variant="title" style={styles.cardTitle}>
            Subjects
          </Text>
          {journey.subjects.length === 0 ? (
            <Text variant="body" color="textSecondary" style={styles.pad}>
              This path has no subjects yet.
            </Text>
          ) : null}
          {journey.subjects.map((s, i) => (
            <Touchable
              key={s.id}
              onPress={() => openSubject(s)}
              disabled={s.locked}
              accessibilityRole="button"
              accessibilityState={{ disabled: s.locked }}
              accessibilityLabel={`${i + 1}. ${s.name}${
                s.locked
                  ? `, locked. ${s.lockMessage ?? ''}`
                  : `, ${s.percent}% done`
              }`}
              style={[styles.subject, styles.divider]}
              testID={`learnPath.subject.${s.id}`}
            >
              <View style={[styles.step, s.locked && styles.stepLocked]}>
                {s.locked ? (
                  <Lock size={14} color={colors.textMuted} />
                ) : (
                  <Text variant="captionStrong" color="secondary">
                    {String(i + 1)}
                  </Text>
                )}
              </View>
              <View style={styles.flex}>
                <Text
                  variant="subtitle"
                  color={s.locked ? 'textSecondary' : 'textPrimary'}
                >
                  {s.name}
                </Text>
                {s.locked ? (
                  <Text
                    variant="caption"
                    color="textSecondary"
                    testID={`learnPath.subject.${s.id}.lock`}
                  >
                    {s.lockMessage ?? 'Locked'}
                  </Text>
                ) : (
                  <>
                    <Text variant="caption" color="textSecondary">
                      {`${s.completed} of ${s.total} done · ${s.percent}%`}
                    </Text>
                    <View style={styles.bar}>
                      <ProgressBar
                        value={s.percent / 100}
                        width="100%"
                        tone={s.percent >= 100 ? 'success' : 'secondary'}
                      />
                    </View>
                  </>
                )}
              </View>
              {s.locked ? null : (
                <ChevronRight size={18} color={colors.textMuted} />
              )}
            </Touchable>
          ))}
        </Card>

        {home.badges.length > 0 || home.nextBadges.length > 0 ? (
          <Card testID="learnPath.badges">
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
                    testID={`learnPath.badge.${b.name}`}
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
                testID={`learnPath.nextBadge.${b.name}`}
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

        {home.rankLine ? (
          <View style={styles.rank} testID="learnPath.rank">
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
          testID="learnPath.tabs"
        />
        {tab === 'board' ? <BoardPanel /> : <LedgerPanel />}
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
          label="Learn"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={back}
          testID="learnPath.back"
        />
      }
      testID="learnPath"
    >
      {body}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.md, paddingBottom: t.space.xxl },
  gap: { gap: 18 },
  flex: { flex: 1 },
  intro: { marginTop: 6 },
  mb: { marginBottom: t.space.md },
  chips: { gap: t.space.sm },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: t.colors.primarySoft,
    borderColor: t.colors.primaryBorder,
  },
  comeback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.success,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.primary,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    marginBottom: t.space.sm,
  },
  diffs: { marginTop: t.space.md, gap: t.space.xs },
  diff: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: {
    paddingHorizontal: t.layout.cardPaddingX,
    paddingTop: t.layout.cardPaddingY,
    paddingBottom: t.space.md,
  },
  pad: {
    paddingHorizontal: t.layout.cardPaddingX,
    paddingBottom: t.layout.cardPaddingY,
  },
  subject: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: 14,
    paddingHorizontal: t.layout.cardPaddingX,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.divider },
  step: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  stepLocked: { backgroundColor: t.colors.surfaceMuted },
  bar: { marginTop: 6 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  nextBadge: { marginTop: t.space.lg },
  rank: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.xs,
  },
}));
