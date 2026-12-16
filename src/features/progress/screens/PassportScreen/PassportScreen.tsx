import React, { useEffect, useRef, useState } from 'react';
import Clipboard from '@react-native-clipboard/clipboard';
import { useNavigation } from '@react-navigation/native';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Link2,
  PenLine,
  Plus,
  ShieldCheck,
} from 'lucide-react-native';
import { RefreshControl, ScrollView, Switch, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { openExternal } from '@services/links/openLink';
import { makeStyles, useTheme } from '@theme';
import {
  Avatar,
  Card,
  ErrorState,
  ProgressBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
  toast,
  useDevScroll,
} from '@ui';
import { progressApi } from '../../api/progress.api';
import {
  AchievementFormSheet,
  ProfileEditSheet,
} from '../../components/passportEdit';
import { PButton, Tag, useProto } from '../../components/proto';
import type {
  PassportProfile,
  PassportRow,
  PassportSkillChips,
} from '../../models/progress.types';

const PRIVATE_TIP =
  'Your Passport is private. Turn on "Public page" to share a link.';

/** IST Passport (prototype `passport`, `.card.pp`): the verified record only, shareable by link. */
export function PassportScreen() {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const devScroll = useDevScroll();
  const navigation = useNavigation();
  const {
    data: pp,
    loading,
    failed,
    error,
    retry,
    refresh,
    refreshing,
  } = useAsyncData(() => progressApi.passport());

  const [editingProfile, setEditingProfile] = useState(false);
  const [adding, setAdding] = useState(false);
  const [switching, setSwitching] = useState(false);

  // back from an achievement (sent, withdrawn, edited): show the new state
  const firstFocus = useRef(true);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        if (firstFocus.current) firstFocus.current = false;
        else refreshRef.current();
      }),
    [navigation],
  );

  const openAchievement = (achievementId: string) =>
    navigation.navigate('PassportAchievement', { achievementId });

  const setPublic = async (on: boolean) => {
    const portfolio = pp?.edit.portfolio;
    if (!portfolio || switching) return;
    setSwitching(true);
    try {
      await progressApi.setPublic(on, portfolio);
      toast.success(
        on
          ? 'Your Passport page is public'
          : 'Your Passport is private again. Copies people already saved stay with them.',
        { placement: 'bottom' },
      );
      await refresh();
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'bottom' });
    } finally {
      setSwitching(false);
    }
  };

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', { screen: 'ProgressTab' });

  const ok = (pending: boolean) => (
    <View
      style={[
        styles.ok,
        { backgroundColor: pending ? colors.warningSoft : colors.successSoft },
      ]}
    >
      {pending ? (
        <Clock size={13} color={colors.warningText} />
      ) : (
        <Check size={13} color={colors.success} strokeWidth={3} />
      )}
    </View>
  );

  const row = (r: PassportRow, last: boolean) => {
    const body = (
      <>
        {ok(r.pending)}
        <View style={p.sp}>
          <Text variant="cardTitle">{r.title}</Text>
          <Text variant="caption" color="textSecondary">
            {r.detail}
          </Text>
        </View>
        <Text variant="caption" color="textSecondary">
          {r.date}
        </Text>
        {r.achievementId ? (
          <ChevronRight size={16} color={colors.textSecondary} />
        ) : null}
      </>
    );
    const id = r.achievementId;
    return id ? (
      <Touchable
        key={r.id}
        onPress={() => openAchievement(id)}
        accessibilityRole="button"
        accessibilityLabel={`${r.title}, ${r.date}`}
        style={[styles.row, !last && styles.rowLine]}
        testID={`passport.row.${r.id}`}
      >
        {body}
      </Touchable>
    ) : (
      <View
        key={r.id}
        style={[styles.row, !last && styles.rowLine]}
        testID={`passport.row.${r.id}`}
      >
        {body}
      </View>
    );
  };

  const profileSection = (pr: PassportProfile) => (
    <View style={[styles.sec, styles.profile]} testID="passport.profile">
      {pr.bio ? (
        <Text color="textBody" testID="passport.bio">
          {pr.bio}
        </Text>
      ) : null}
      {pr.official.length ? (
        <View style={styles.facts} testID="passport.official">
          {pr.official.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                {f.label}
              </Text>
              <Text variant="bodyStrong">{f.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {pr.links.length ? (
        <View style={styles.wrap} testID="passport.links">
          {pr.links.map(l => (
            <Touchable
              key={l.key}
              onPress={() => openExternal(l.url)}
              accessibilityRole="link"
              accessibilityLabel={`${l.label}: ${l.url}`}
              style={styles.link}
              testID={`passport.link.${l.key}`}
            >
              <ExternalLink size={13} color={colors.secondary} />
              <Text variant="captionStrong" color="secondary">
                {l.label}
              </Text>
            </Touchable>
          ))}
        </View>
      ) : null}
      {pr.interests.length ? (
        <View style={styles.gap6}>
          <Text variant="caption" color="textSecondary">
            Interests
          </Text>
          <View style={styles.wrap} testID="passport.interests">
            {pr.interests.map(i => (
              <Tag key={i} label={i} />
            ))}
          </View>
        </View>
      ) : null}
      <View style={styles.gap6} testID="passport.completeness">
        <View style={p.row}>
          <Text variant="caption" color="textSecondary" style={p.sp}>
            Profile complete
          </Text>
          <Text variant="captionStrong">{pr.completeness}%</Text>
        </View>
        <ProgressBar
          value={pr.completeness / 100}
          accessibilityLabel={`Profile ${pr.completeness} percent complete`}
        />
      </View>
    </View>
  );

  const skillsSection = (sk: PassportSkillChips) => (
    <View style={styles.sec} testID="passport.skills">
      <Text variant="subtitle" style={styles.secTitle}>
        Skills
      </Text>
      {sk.verified.length ? (
        <View style={styles.wrap}>
          {sk.verified.map(s => {
            const label = `${s.name} · ${s.level}`;
            const chip = (
              <>
                <Text variant="captionStrong" color="successText">
                  {label}
                </Text>
                <Check size={13} color={colors.success} strokeWidth={3} />
              </>
            );
            const id = s.achievementId;
            return id ? (
              <Touchable
                key={s.id}
                onPress={() => openAchievement(id)}
                accessibilityRole="button"
                accessibilityLabel={`${label}, verified`}
                style={[styles.chip, styles.chipOk]}
                testID={`passport.skill.${s.id}`}
              >
                {chip}
              </Touchable>
            ) : (
              <View
                key={s.id}
                style={[styles.chip, styles.chipOk]}
                testID={`passport.skill.${s.id}`}
              >
                {chip}
              </View>
            );
          })}
        </View>
      ) : (
        <Text variant="body" color="textSecondary">
          No verified skills yet. Pass a level test to add one.
        </Text>
      )}
      {sk.selfReported.length ? (
        <View style={styles.self} testID="passport.selfReported">
          <View style={styles.wrap}>
            {sk.selfReported.map(s => (
              <View
                key={s.id}
                style={styles.chip}
                testID={`passport.selfSkill.${s.id}`}
              >
                <Text variant="captionStrong" color="textBody">
                  {s.level ? `${s.name} · ${s.level}` : s.name}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="caption" color="textSecondary">
            Self-reported. IST hasn't checked these yet.
          </Text>
        </View>
      ) : null}
    </View>
  );

  const section = (
    title: string,
    rows: React.ReactNode[],
    empty: string,
    testID: string,
  ) => (
    <View style={styles.sec} testID={testID}>
      <Text variant="subtitle" style={styles.secTitle}>
        {title}
      </Text>
      {rows.length ? (
        rows
      ) : (
        <Text variant="body" color="textSecondary">
          {empty}
        </Text>
      )}
    </View>
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <PButton
          label="Progress"
          icon={ArrowLeft}
          small
          onPress={back}
          testID="passport.back"
        />
      }
      testID="passport.screen"
    >
      <ScrollView
        // dev screenshots only: remount once data arrives so the start offset isn't clamped
        key={devScroll.contentOffset && pp ? 'ready' : 'loading'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/*
        Prototype .hd squeezes the intro into a 63 pt column beside the
        buttons at 390 pt; the buttons sit below instead (readable).
      */}
        <View style={styles.hd}>
          <Text variant="display" accessibilityRole="header">
            IST Passport
          </Text>
          <Text color="textSecondary">
            Your verified record. Only results checked by IST appear here, so
            anyone you share it with can trust it.
          </Text>
        </View>
        <View style={styles.actions}>
          <PButton
            label="Copy link"
            icon={Link2}
            disabled={!pp}
            onPress={() => {
              if (!pp) return;
              if (!pp.shareUrl) {
                toast.neutral(PRIVATE_TIP, { placement: 'bottom' });
                return;
              }
              Clipboard.setString(pp.shareUrl);
              toast.success('Passport link copied', { placement: 'bottom' });
            }}
            testID="passport.copy"
          />
          <PButton
            label="Edit profile"
            icon={PenLine}
            disabled={!pp?.edit.profile}
            onPress={() => setEditingProfile(true)}
            testID="passport.edit"
          />
          <PButton
            label="Add achievement"
            icon={Plus}
            variant="p"
            disabled={!pp}
            onPress={() => setAdding(true)}
            testID="passport.add"
          />
        </View>
        {pp?.edit.portfolio ? (
          <Card style={styles.publicRow} testID="passport.public">
            <View style={p.sp}>
              <Text variant="bodyStrong">Public page</Text>
              <Text variant="caption" color="textSecondary">
                {pp.shareUrl
                  ? 'On: anyone with the link can see your verified record.'
                  : 'Off: only you can see your Passport.'}
              </Text>
            </View>
            <Switch
              value={!!pp.shareUrl}
              onValueChange={setPublic}
              disabled={switching}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.surface}
              accessibilityLabel="Public page"
              testID="passport.public.switch"
            />
          </Card>
        ) : null}

        {loading ? (
          <View style={styles.gap} testID="passport.loading">
            <Skeleton height={120} radius={10} />
            <Skeleton height={300} radius={10} />
          </View>
        ) : failed || !pp ? (
          <ErrorState
            title="Couldn't load your Passport"
            message={error}
            onRetry={retry}
          />
        ) : (
          <Card clip testID="passport.card">
            <View style={styles.id}>
              {pp.profile?.photoUrl ? (
                <Avatar
                  name={pp.name}
                  initials={pp.initials}
                  imageUrl={pp.profile.photoUrl}
                  size={60}
                  testID="passport.photo"
                />
              ) : (
                <View style={styles.av}>
                  <Text variant="headline" color="secondary">
                    {pp.initials}
                  </Text>
                </View>
              )}
              <View style={styles.idText}>
                <Text variant="headline" style={styles.name}>
                  {pp.name}
                </Text>
                {pp.profile?.headline ? (
                  <Text
                    variant="bodyStrong"
                    style={styles.name}
                    testID="passport.headline"
                  >
                    {pp.profile.headline}
                  </Text>
                ) : null}
                <Text color="textSecondary">{pp.programme}</Text>
              </View>
              <View style={styles.meta}>
                <View>
                  <Text variant="caption" color="textSecondary">
                    Passport ID
                  </Text>
                  <Text variant="bodyStrong" testID="passport.id">
                    {pp.passportId}
                  </Text>
                </View>
                <View>
                  <Text variant="caption" color="textSecondary">
                    Last updated
                  </Text>
                  <Text variant="bodyStrong">{pp.updated}</Text>
                </View>
                <Tag label="Verified by IST" icon={ShieldCheck} tone="gr" />
              </View>
            </View>
            {pp.profile ? profileSection(pp.profile) : null}
            <View style={styles.stats}>
              {[
                { v: pp.skillChips.verified.length, l: 'Verified skills' },
                {
                  v: pp.contributions.filter(c => !c.pending).length,
                  l: 'Achievements',
                },
                {
                  v: pp.contests.filter(c => !c.pending).length,
                  l: 'Contest results',
                },
              ].map((s, i) => (
                <View key={s.l} style={[styles.stat, i > 0 && styles.statLine]}>
                  <Text variant="stat">{s.v}</Text>
                  <Text variant="caption" color="textSecondary">
                    {s.l}
                  </Text>
                </View>
              ))}
            </View>

            {skillsSection(pp.skillChips)}
            {section(
              'Achievements',
              pp.contributions.map((r, i) =>
                row(r, i === pp.contributions.length - 1),
              ),
              'Certificates, hackathons and roles IST verifies appear here.',
              'passport.contributions',
            )}
            {section(
              'Competition results',
              pp.contests.map((r, i) => row(r, i === pp.contests.length - 1)),
              'Final contest results appear here.',
              'passport.contests',
            )}

            <View style={styles.ft}>
              <ShieldCheck size={14} color={colors.textSecondary} />
              <Text variant="caption" color="textSecondary" style={p.sp}>
                {pp.shareUrl
                  ? `Anyone with the link can check this Passport at ${pp.shareUrl.replace(
                      /^https?:\/\//,
                      '',
                    )}. Practice, XP and badges are not included.`
                  : PRIVATE_TIP}
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>
      {pp ? (
        <ProfileEditSheet
          open={editingProfile}
          edit={pp.edit}
          onClose={() => setEditingProfile(false)}
          onSaved={refresh}
        />
      ) : null}
      <AchievementFormSheet
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={id => openAchievement(id)}
      />
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  screen: { paddingHorizontal: 0, paddingVertical: 0 },
  content: {
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xs,
    paddingBottom: 48,
    gap: 20,
  },
  hd: { gap: 6 },
  gap: { gap: 18 },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  publicRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  /** `.pp-id` (phone: 18 side padding) */
  id: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 18,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.divider,
  },
  av: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: t.colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idText: { flex: 1, minWidth: 180 },
  name: { marginBottom: 4 },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  stats: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.divider,
  },
  stat: {
    flex: 1,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    gap: 2,
  },
  statLine: { borderLeftWidth: 1, borderLeftColor: t.colors.divider },
  /** `.pp-sec` */
  sec: {
    paddingTop: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingBottom: 8,
  },
  secTitle: { marginBottom: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowLine: { borderBottomWidth: 1, borderBottomColor: t.colors.divider },
  ok: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profile: {
    gap: 14,
    paddingBottom: t.layout.cardPaddingY,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.divider,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: 18 },
  fact: { minWidth: 120, gap: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap6: { gap: 6 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 28,
    paddingHorizontal: 11,
    borderRadius: 14,
    backgroundColor: t.colors.surfaceMuted,
  },
  chipOk: { backgroundColor: t.colors.successSoft },
  self: { gap: 6, marginTop: 12 },
  /** `.pp-ft` */
  ft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    marginTop: 14,
    backgroundColor: t.colors.surfaceMuted,
  },
}));
