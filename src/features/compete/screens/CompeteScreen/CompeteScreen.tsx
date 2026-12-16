import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  Award,
  Check,
  ChevronRight,
  Clock,
  Rocket,
  Trophy,
  Upload,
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
  PageHeading,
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
import { tagStyle } from '../../components/tagStyle';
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

type Tab = 'contests' | 'hackathons' | 'results';

/**
 * Compete tab (prototype `compete`): Contests (live + open for registration),
 * Hackathons (IST + outside claims), My results. Links to Programs.
 */
export function CompeteScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const devScroll = useDevScroll();
  const q = useAsyncData(competeApi.getOverview, []);
  const [tab, setTab] = useState<Tab>('contests');
  const [registering, setRegistering] = useState<Contest | null>(null);
  const [outsideOpen, setOutsideOpen] = useState(false);

  const data = q.data;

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
        refreshControl={
          <RefreshControl
            refreshing={q.refreshing}
            onRefresh={q.refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <PageHeading
          title="Compete"
          intro="Contests and hackathons with other IST students. Fair rules, and every result is reviewed by a person."
          testID="compete.heading"
        />
        <View style={styles.tabs}>
          <PageTabs
            tabs={[
              { key: 'contests', label: 'Contests' },
              { key: 'hackathons', label: 'Hackathons' },
              { key: 'results', label: 'My results' },
            ]}
            active={tab}
            onChange={setTab}
            testID="compete.tabs"
          />
        </View>

        {q.loading ? (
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

        {/* Not in the prototype (its side menu links Programs); the bottom tab
            bar has no Programs tab, so this card is the way in. */}
        <Card style={styles.programs}>
          <Touchable
            style={styles.programsRow}
            onPress={() =>
              navigation.navigate('Main', {
                screen: 'CompeteTab',
                params: { screen: 'Programs' },
              })
            }
            accessibilityLabel="Programs: Build & Earn, Launchpad and more"
            testID="compete.programs"
          >
            <View style={styles.programsIcon}>
              <Rocket size={20} color={colors.secondary} />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">Programs</Text>
              <Text variant="caption" color="textSecondary">
                Build & Earn, Launchpad and more. Real projects with mentors.
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textPrimary} />
          </Touchable>
        </Card>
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

/** h2 above a block: 20/28, 20 below the tabs, 26 below a card, 14 above its card */
function SectionTitle({ title, first }: { title: string; first?: boolean }) {
  const styles = useStyles();
  return (
    <Text
      variant="headline"
      accessibilityRole="header"
      style={[styles.sec, !first && styles.secAfterCard]}
    >
      {title}
    </Text>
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
              <Chip
                label={h.status.label}
                tone={h.status.tone}
                style={tagStyle}
                testID={`compete.hackathon.${h.id}.status`}
              />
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
            <View>
              <Text variant="headline">{h.title}</Text>
              {h.organiser ? (
                <Text variant="caption" color="textSecondary">
                  {`By ${h.organiser}`}
                </Text>
              ) : null}
            </View>
            {h.summary ? (
              <Text variant="body" color="textSecondary" numberOfLines={3}>
                {h.summary}
              </Text>
            ) : null}
            <Text variant="body" color="textSecondary">
              {[h.dates, h.format].filter(Boolean).join(' · ')}
            </Text>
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
        <Text variant="headline">Took part in a hackathon outside IST?</Text>
        <Text variant="body" color="textSecondary">
          Add it with proof (certificate or result link). Your campus checks it
          before it reaches your Passport.
        </Text>
        <Button
          label="Add an outside hackathon"
          icon={Upload}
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
    paddingTop: t.space.xl,
    paddingBottom: t.space.xxl,
  },
  // prototype: 22 between the intro and the tabs, 20 below the tabs
  tabs: { marginTop: 22, marginBottom: 20 },
  sec: { marginBottom: 14 },
  secAfterCard: { marginTop: 26 },
  list: { gap: 18 },
  cardSpace: { marginTop: 18 },
  skeletonCard: { gap: t.space.sm },
  // prototype .card.cc: 12 gap (padding is the shared card padding)
  cc: { gap: t.space.md },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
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
  programs: { marginTop: 26 },
  programsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  programsIcon: {
    width: 40,
    height: 40,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
}));
