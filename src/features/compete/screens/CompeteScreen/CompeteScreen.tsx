import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  Award,
  Check,
  ChevronRight,
  Clock,
  Rocket,
  Trophy,
} from 'lucide-react-native';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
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
  toast,
  Touchable,
  useDevScroll,
} from '@ui';
import { competeApi } from '../../api/compete.api';
import { ContestCard } from '../../components/ContestCard';
import { LiveContestCard } from '../../components/LiveContestCard';
import { OutsideHackathonSheet } from '../../components/OutsideHackathonSheet';
import { RegisterSheet } from '../../components/RegisterSheet';
import { SectionTitle } from '../../components/SectionTitle';
import { tagStyle } from '../../components/tagStyle';
import { TeamsTab } from '../../components/TeamsTab';
import { useTeams } from '../../hooks/useTeams';
import type {
  CompeteOverview,
  Contest,
  HackathonSummary,
  MyResultRow,
} from '../../models/compete.types';
import {
  reminderSet,
  selectCompete,
  waitlistToggled,
} from '../../store/compete.slice';

type Tab = 'contests' | 'hackathons' | 'results' | 'teams';

/**
 * Compete tab (prototype `compete`): Contests (live + open for registration),
 * Hackathons (IST + outside claims), My results, Teams (invitations,
 * my teams, create a team). Programs is a separate flow.
 */
export function CompeteScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const devScroll = useDevScroll();
  const q = useAsyncData(competeApi.getOverview, []);
  const teams = useTeams();
  const [tab, setTab] = useState<Tab>('contests');
  const [registering, setRegistering] = useState<Contest | null>(null);
  const [outsideOpen, setOutsideOpen] = useState(false);

  const data = q.data;
  const refresh = () => {
    q.refresh();
    teams.refresh();
  };

  return (
    <Screen
      edges={[]}
      scroll={false}
      contentStyle={styles.screen}
      testID="compete.screen"
    >
      <ScrollView
        // remount once data is in, so a dev launch offset isn't clamped to the skeleton
        key={q.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        // also for its sheets: else the first tap there only shuts the keyboard
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={q.refreshing || teams.pulling}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* the title is in the app header */}
        <Text variant="body" color="textSecondary" testID="compete.heading">
          Contests and hackathons with other IST students. Fair rules, and every
          result is reviewed by a person.
        </Text>
        <View style={styles.tabs}>
          <PageTabs
            tabs={[
              { key: 'contests', label: 'Contests' },
              { key: 'hackathons', label: 'Hackathons' },
              { key: 'results', label: 'My results' },
              {
                key: 'teams',
                label: 'Teams',
                count: teams.data?.invites.length,
              },
            ]}
            active={tab}
            onChange={setTab}
            fill="content"
            testID="compete.tabs"
          />
        </View>

        {tab === 'teams' ? (
          <TeamsTab
            teams={teams}
            contests={data?.teamContests ?? []}
            contextTitles={data?.contextTitles ?? {}}
          />
        ) : q.loading ? (
          <LoadingCards />
        ) : q.failed || !data ? (
          <Card>
            <ErrorState
              title="Couldn't load contests"
              message={q.error}
              onRetry={q.retry}
              testID="compete.error"
            />
          </Card>
        ) : tab === 'contests' ? (
          <ContestsTab
            data={data}
            onJoin={id => navigation.navigate('ContestRoom', { contestId: id })}
            onRegister={setRegistering}
          />
        ) : tab === 'hackathons' ? (
          <HackathonsTab
            hackathons={data.hackathons}
            onOpen={id => navigation.navigate('Hackathon', { hackathonId: id })}
            onAddOutside={() => setOutsideOpen(true)}
          />
        ) : (
          <ResultsTab
            results={data.results}
            onOpen={id =>
              navigation.navigate('ContestResults', { contestId: id })
            }
          />
        )}
      </ScrollView>

      <RegisterSheet
        contest={registering}
        onClose={() => setRegistering(null)}
      />
      <OutsideHackathonSheet
        open={outsideOpen}
        onClose={() => setOutsideOpen(false)}
      />
    </Screen>
  );
}

function LoadingCards() {
  const styles = useStyles();
  return (
    <View style={styles.list} testID="compete.loading">
      {[0, 1, 2].map(i => (
        <Card key={i} style={styles.skeletonCard}>
          <Skeleton width={80} height={20} radius={10} />
          <Skeleton width="70%" height={18} />
          <Skeleton width="50%" height={14} />
          <Skeleton height={6} />
        </Card>
      ))}
    </View>
  );
}

function ContestsTab({
  data,
  onJoin,
  onRegister,
}: {
  data: CompeteOverview;
  onJoin: (id: string) => void;
  onRegister: (c: Contest) => void;
}) {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const s = useAppSelector(selectCompete);

  const remind = (c: Contest, isRegistered: boolean) => {
    dispatch(reminderSet(c.id));
    toast.success(
      isRegistered
        ? 'Reminder set for 1 hour before'
        : "We'll remind you when registration opens",
      { placement: 'bottom' },
    );
  };
  const waitlist = (c: Contest) => {
    const leaving = !!s.waitlisted[c.id];
    dispatch(waitlistToggled(c.id));
    if (leaving)
      toast.neutral('Removed from the waitlist', { placement: 'bottom' });
    else
      toast.success(
        "You're 4th on the waitlist. We'll tell you if a spot opens",
        { placement: 'bottom' },
      );
  };

  return (
    <View testID="compete.contests">
      {data.live ? (
        <>
          <SectionTitle title="Happening now" first />
          <LiveContestCard
            live={data.live}
            onJoin={() => onJoin(data.live!.id)}
          />
        </>
      ) : null}
      <SectionTitle title="Open for registration" first={!data.live} />
      {data.contests.length === 0 ? (
        <Card>
          <EmptyState
            icon={Trophy}
            title="No contests open right now"
            message="New contests are announced every week. Check back soon."
            testID="compete.contests.empty"
          />
        </Card>
      ) : (
        data.contests.map((c, i) => {
          const isRegistered = c.registered || !!s.registered[c.id];
          return (
            <View key={c.id} style={i > 0 && styles.cardSpace}>
              <ContestCard
                contest={c}
                registered={isRegistered}
                registeredNow={!c.registered && !!s.registered[c.id]}
                waitlisted={!!s.waitlisted[c.id]}
                reminded={!!s.reminders[c.id]}
                onRegister={() => onRegister(c)}
                onWaitlist={() => waitlist(c)}
                onRemind={() => remind(c, isRegistered)}
              />
            </View>
          );
        })
      )}
    </View>
  );
}

function HackathonsTab({
  hackathons,
  onOpen,
  onAddOutside,
}: {
  hackathons: HackathonSummary[];
  onOpen: (id: string) => void;
  onAddOutside: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const claim = useAppSelector(s => selectCompete(s).outsideClaim);
  return (
    <View style={styles.list} testID="compete.hackathons">
      {hackathons.length === 0 ? (
        <Card>
          <EmptyState
            icon={Rocket}
            title="No hackathons open right now"
            message="We'll post the next IST hackathon here."
            testID="compete.hackathons.empty"
          />
        </Card>
      ) : (
        hackathons.map(h => (
          <Card
            key={h.id}
            style={styles.cc}
            testID={`compete.hackathon.${h.id}`}
          >
            <View style={styles.tags}>
              <Chip label={h.kindLabel} style={tagStyle} />
              {/* the deadline line already says that registration is open */}
              {h.deadline ? null : (
                <Chip
                  label={h.status.label}
                  tone={h.status.tone}
                  style={tagStyle}
                  testID={`compete.hackathon.${h.id}.status`}
                />
              )}
              {h.myRegistration ? (
                <Chip
                  label={h.myRegistration}
                  icon={Check}
                  tone="success"
                  style={tagStyle}
                  testID={`compete.hackathon.${h.id}.registered`}
                />
              ) : null}
            </View>
            <View style={styles.title}>
              <Text variant="headline">{h.title}</Text>
              <Text variant="body" color="textSecondary">
                {[h.teamSize, h.dates, h.mode].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {h.deadline ? (
              <View style={styles.when}>
                <Clock size={15} color={colors.textPrimary} strokeWidth={2} />
                <Text variant="body" style={styles.flex}>
                  {h.deadline}
                </Text>
              </View>
            ) : null}
            <Button
              label="View details"
              variant="primaryOutline"
              onPress={() => onOpen(h.id)}
              testID={`compete.hackathon.${h.id}.open`}
            />
          </Card>
        ))
      )}

      <Card style={styles.cc} testID="compete.outside">
        <Chip label="Outside IST" style={tagStyle} />
        <View style={styles.title}>
          <Text variant="headline">Took part in a hackathon outside IST?</Text>
          <Text variant="body" color="textSecondary">
            Add it with proof (certificate or result link). Your campus checks
            it before it reaches your Passport.
          </Text>
        </View>
        <Button
          label="Add an outside hackathon"
          variant="outline"
          onPress={onAddOutside}
          testID="compete.outside.add"
        />
        {claim ? (
          <View style={styles.claim} testID="compete.outside.claim">
            <View style={styles.claimIcon}>
              <Clock size={16} color={colors.warningText} strokeWidth={2} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{claim}</Text>
              <Text variant="caption" color="textSecondary">
                Claimed · waiting for campus check
              </Text>
            </View>
          </View>
        ) : null}
      </Card>
    </View>
  );
}

function ResultsTab({
  results,
  onOpen,
}: {
  results: MyResultRow[];
  onOpen: (contestId: string) => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (results.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Award}
          title="No results yet"
          message="Take part in a contest and your results show up here."
          testID="compete.results.empty"
        />
      </Card>
    );
  }
  return (
    <Card testID="compete.results">
      {results.map((r, i) => (
        <Touchable
          key={r.contestId}
          style={[styles.resultRow, i > 0 && styles.divider]}
          onPress={() => onOpen(r.contestId)}
          accessibilityLabel={`${r.title}, ${r.rank}, ${r.status}`}
          testID={`compete.result.${r.contestId}`}
        >
          <View style={styles.flex}>
            <Text variant="bodyStrong">{r.title}</Text>
            <Text variant="caption" color="textSecondary">
              {r.meta}
            </Text>
          </View>
          <View style={styles.rank}>
            <Text variant="bodyStrong" style={styles.end}>
              {r.rank}
            </Text>
            <Text
              variant="caption"
              color={r.final ? 'successText' : 'warningText'}
              style={styles.end}
            >
              {r.status}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.textPrimary} strokeWidth={2} />
        </Touchable>
      ))}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.lg,
    paddingBottom: t.space.xxl,
  },
  tabs: { marginTop: t.space.lg, marginBottom: t.space.md },
  list: { gap: t.space.md },
  cardSpace: { marginTop: t.space.md },
  skeletonCard: { gap: t.space.sm },
  cc: { gap: 10 },
  title: { gap: 2 },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  claim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 10,
  },
  claimIcon: {
    width: 36,
    height: 36,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  divider: {
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
  },
  rank: { alignItems: 'flex-end', flexShrink: 0, maxWidth: '52%' },
  end: { textAlign: 'right' },
  flex: { flex: 1 },
}));
