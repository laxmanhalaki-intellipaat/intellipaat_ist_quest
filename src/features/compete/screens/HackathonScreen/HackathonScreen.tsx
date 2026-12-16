import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Info,
  Trophy,
  Upload,
} from 'lucide-react-native';
import { View } from 'react-native';
import { openLink } from '@services/links/openLink';
import { openWebApp } from '@services/links/webApp';
import { makeStyles, radii, useTheme } from '@theme';
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ProgressBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { HackRegisterCard } from '../../components/HackRegisterCard';
import { HackTeamCard } from '../../components/HackTeamCard';
import { tagStyle } from '../../components/tagStyle';
import { useHackathon } from '../../hooks/useHackathon';
import type {
  Hackathon,
  HackRound,
  HackStage,
  HackStatement,
} from '../../models/compete.types';
import { hackathonWebUrl } from '../../utils/compete';

const PROBLEM_TIP =
  'Each problem takes a limited number of teams. Open innovation lets you bring your own idea.';

/**
 * Hackathon hub (prototype `hack`) on GET /quest/hackathons/{id or slug}:
 * registration, how it runs, overview and rules, problem statements, rounds,
 * team, awards.
 */
export function HackathonScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const route = useRoute();
  const hackathonId = String(
    (route.params as { hackathonId?: string | number } | undefined)
      ?.hackathonId ?? '',
  );
  const q = useHackathon(hackathonId);
  const [chosen, setChosen] = useState<number | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  return (
    <Screen
      edges={['top']}
      onRefresh={q.data ? q.refresh : undefined}
      refreshing={q.refreshing && !q.busy}
      contentStyle={styles.content}
      topBar={
        <Button
          label="Hackathons"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={navigation.goBack}
          testID="hack.back"
        />
      }
      testID="hack.screen"
    >
      {q.loading ? (
        <View style={styles.gap} testID="hack.loading">
          <Skeleton width="80%" height={40} />
          <Skeleton height={60} />
          <Skeleton height={200} radius={radii.lg} />
          <Skeleton height={300} radius={radii.lg} />
        </View>
      ) : q.failed || !q.data ? (
        <Card>
          <ErrorState
            title="Couldn't load the hackathon"
            message={q.error}
            onRetry={q.retry}
            testID="hack.error"
          />
        </Card>
      ) : (
        <HackathonBody
          hack={q.data}
          chosen={chosen}
          onChoose={setChosen}
          register={
            <HackRegisterCard
              hack={q.data}
              chosen={titleOf(q.data, chosen)}
              registeredStatement={titleOf(
                q.data,
                q.data.registration?.statementId ?? null,
              )}
              busy={
                q.busy === 'register' || q.busy === 'withdraw' ? q.busy : null
              }
              errors={q.errors}
              onRegister={async () => {
                if (await q.register(chosen ?? undefined)) setChosen(null);
              }}
              onWithdraw={() => setConfirmWithdraw(true)}
            />
          }
          team={
            <HackTeamCard
              team={q.data.team}
              needsTeam={q.data.needsTeam}
              registered={q.data.registered}
              teamMin={q.data.teamMin}
              teamMax={q.data.teamMax}
              busy={
                q.busy === 'createTeam' ||
                q.busy === 'invite' ||
                q.busy === 'lock'
                  ? q.busy
                  : null
              }
              errors={q.errors}
              onCreate={q.createTeam}
              onInvite={q.invite}
              onLock={q.lock}
            />
          }
        />
      )}
      <ConfirmDialog
        visible={confirmWithdraw}
        title="Withdraw from this hackathon?"
        message={
          q.data?.team
            ? 'Your team leaves the hackathon. You can register again while registration is open.'
            : 'You can register again while registration is open.'
        }
        confirmLabel="Withdraw"
        loading={q.busy === 'withdraw'}
        onCancel={() => setConfirmWithdraw(false)}
        onConfirm={async () => {
          await q.withdraw();
          setConfirmWithdraw(false);
        }}
        testID="hack.withdrawDialog"
      />
    </Screen>
  );
}

const titleOf = (h: Hackathon, id: number | null) =>
  id == null ? null : h.statements.find(s => s.id === id)?.title ?? null;

function HackathonBody({
  hack: h,
  chosen,
  onChoose,
  register,
  team,
}: {
  hack: Hackathon;
  chosen: number | null;
  onChoose: (id: number) => void;
  register: React.ReactNode;
  team: React.ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [tipOpen, setTipOpen] = useState(false);
  const pick = h.registered ? h.registration?.statementId ?? null : chosen;
  const canPick = !h.registered && h.canRegister;

  return (
    <View style={styles.blocks}>
      <View>
        <Text variant="display" accessibilityRole="header" testID="hack.title">
          {h.title}
        </Text>
        <Text variant="body" color="textSecondary" style={styles.sub}>
          {h.intro}
        </Text>
        <View style={styles.tags}>
          <Chip
            label={h.status.label}
            tone={h.status.tone}
            style={tagStyle}
            testID="hack.status"
          />
          {h.features.map(f => (
            <Chip key={f} label={f} tone="secondary" style={tagStyle} />
          ))}
        </View>
      </View>

      {register}

      {h.stages.length > 1 ? (
        <Card testID="hack.stages">
          <Text variant="cardTitle" style={styles.sec}>
            How it runs
          </Text>
          <Stages stages={h.stages} />
        </Card>
      ) : null}

      <Card testID="hack.overview">
        <Text variant="cardTitle" style={styles.sec}>
          About
        </Text>
        {h.description ? (
          <Text variant="body" color="textSecondary">
            {h.description}
          </Text>
        ) : null}
        <View style={styles.facts}>
          {h.facts.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text
                variant="caption"
                color="textSecondary"
                style={styles.factLabel}
              >
                {f.label}
              </Text>
              <Text variant="bodyStrong" style={styles.flex}>
                {f.value}
              </Text>
            </View>
          ))}
        </View>
        {h.rules ? (
          <View style={styles.rules} testID="hack.rules">
            <Text variant="bodyStrong">Rules</Text>
            <Text variant="body" color="textSecondary" style={styles.sub}>
              {h.rules}
            </Text>
          </View>
        ) : null}
      </Card>

      {h.tracks.length > 0 ? (
        <Card testID="hack.tracks">
          <Text variant="cardTitle" style={styles.sec}>
            Tracks
          </Text>
          {h.tracks.map((t, i) => (
            <View
              key={t.id}
              style={[styles.lrow, i < h.tracks.length - 1 && styles.divider]}
            >
              <View style={styles.flex}>
                <Text variant="bodyStrong">{t.title}</Text>
                {t.description ? (
                  <Text variant="caption" color="textSecondary">
                    {t.description}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <Card testID="hack.problems">
        <View style={styles.secRow}>
          <Text variant="cardTitle" style={styles.flex}>
            {canPick ? 'Pick a problem' : 'Problems'}
          </Text>
          <Touchable
            onPress={() => setTipOpen(o => !o)}
            accessibilityRole="button"
            accessibilityLabel={PROBLEM_TIP}
            style={styles.tip}
            testID="hack.problems.tip"
          >
            <Info size={16} color={colors.textSecondary} strokeWidth={2} />
          </Touchable>
        </View>
        {tipOpen ? (
          <Text variant="caption" color="textSecondary" style={styles.tipText}>
            {PROBLEM_TIP}
          </Text>
        ) : null}
        {h.statements.length === 0 ? (
          <EmptyState
            title="Problems are announced soon"
            testID="hack.problems.empty"
          />
        ) : (
          h.statements.map((p, i) => (
            <StatementRow
              key={p.id}
              statement={p}
              last={i === h.statements.length - 1}
              mine={pick === p.id}
              canPick={canPick}
              onChoose={() => onChoose(p.id)}
            />
          ))
        )}
      </Card>

      <Card testID="hack.submission">
        <View style={styles.secRow}>
          <Text variant="cardTitle" style={styles.flex}>
            Your submission
          </Text>
          <Text variant="caption" color="textSecondary">
            Locks at each deadline
          </Text>
        </View>
        {h.rounds.length === 0 ? (
          <Text variant="body" color="textSecondary" style={styles.empty}>
            Rounds are announced soon.
          </Text>
        ) : (
          h.rounds.map((r, i) => (
            <RoundRow
              key={r.id}
              round={r}
              last={i === h.rounds.length - 1}
              registered={h.registered}
              slug={h.slug}
            />
          ))
        )}
      </Card>

      {team}

      {h.awards.length > 0 ? (
        <Card testID="hack.awards">
          <Text variant="cardTitle" style={styles.sec}>
            Awards
          </Text>
          {h.awards.map((a, i) => (
            <View
              key={`${a.title}-${i}`}
              style={[styles.lrow, i < h.awards.length - 1 && styles.divider]}
            >
              <View style={styles.ico}>
                <Trophy size={16} color={colors.secondary} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{a.title}</Text>
                {a.detail ? (
                  <Text variant="caption" color="textSecondary">
                    {a.detail}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

function StatementRow({
  statement: p,
  last,
  mine,
  canPick,
  onChoose,
}: {
  statement: HackStatement;
  last: boolean;
  mine: boolean;
  canPick: boolean;
  onChoose: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View
      style={[styles.stmt, !last && styles.divider]}
      testID={`hack.problem.${p.id}`}
    >
      <View style={styles.stmtHead}>
        <View style={styles.flex}>
          <Text variant="caption" color="textSecondary">
            {[p.code, p.track ?? (p.openInnovation ? 'Any track' : '')]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Text variant="bodyStrong">{p.title}</Text>
        </View>
        <View style={styles.side}>
          <Text
            variant="caption"
            color="textSecondary"
            style={styles.right}
            testID={`hack.problem.${p.id}.capacity`}
          >
            {p.capacityLabel}
          </Text>
          {mine ? (
            <Chip
              label="Your pick"
              tone="success"
              style={[tagStyle, styles.sideGap]}
              testID={`hack.problem.${p.id}.chosen`}
            />
          ) : p.full ? (
            <Chip
              label="Full"
              tone="primary"
              style={[tagStyle, styles.sideGap]}
              testID={`hack.problem.${p.id}.full`}
            />
          ) : canPick && p.canChoose ? (
            <Button
              label="Choose"
              size="sm"
              variant="outline"
              onPress={onChoose}
              style={styles.sideGap}
              testID={`hack.problem.${p.id}.choose`}
            />
          ) : null}
        </View>
      </View>
      {p.fill != null ? (
        <View style={styles.barGap}>
          <ProgressBar
            value={p.fill}
            tone={p.full ? 'primary' : 'secondary'}
            width="100%"
            height={6}
            accessibilityLabel={p.capacityLabel}
          />
        </View>
      ) : null}
      <Text
        variant="body"
        color="textSecondary"
        numberOfLines={open ? undefined : 3}
        style={styles.body}
      >
        {p.body}
      </Text>
      <Touchable
        onPress={() => setOpen(o => !o)}
        accessibilityRole="button"
        testID={`hack.problem.${p.id}.more`}
      >
        <Text variant="captionStrong" color="textLink">
          {open ? 'Show less' : 'Read more'}
        </Text>
      </Touchable>
      {p.versionNote ? (
        <View style={styles.change} testID={`hack.problem.${p.id}.version`}>
          <Text variant="captionStrong">{p.versionNote}</Text>
          {p.changeNote ? (
            <Text variant="caption" color="textSecondary">
              {p.changeNote}
            </Text>
          ) : null}
        </View>
      ) : null}
      {p.resources.map((r, i) => (
        <Touchable
          key={`${r.url}-${i}`}
          onPress={() => openLink(r.url, { title: r.title })}
          accessibilityRole="link"
          style={styles.resource}
          testID={`hack.problem.${p.id}.resource.${i}`}
        >
          <FileText size={15} color={colors.textLink} strokeWidth={2} />
          <Text variant="caption" color="textLink" style={styles.flex}>
            {r.title}
          </Text>
        </Touchable>
      ))}
    </View>
  );
}

function RoundRow({
  round: r,
  last,
  registered,
  slug,
}: {
  round: HackRound;
  last: boolean;
  registered: boolean;
  slug: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View
      style={[styles.round, !last && styles.divider]}
      testID={`hack.round.${r.id}`}
    >
      <View style={styles.roundHead}>
        <View style={styles.ico}>
          <Upload size={16} color={colors.secondary} strokeWidth={2} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{r.title}</Text>
          <Text variant="caption" color="textSecondary">
            {r.detail}
          </Text>
        </View>
        <Chip
          label={r.submitted ? 'Submitted' : r.statusLabel}
          tone={
            r.submitted ? 'success' : r.state === 'now' ? 'primary' : 'neutral'
          }
          style={tagStyle}
        />
      </View>
      {r.acceptingSubmissions ? (
        registered ? (
          <View style={styles.roundWeb}>
            <Text variant="caption" color="textSecondary">
              Submissions are made on the IST web app for now.
            </Text>
            <Button
              label="Submit on web"
              icon={ExternalLink}
              variant="primaryOutline"
              size="sm"
              onPress={() => openWebApp(hackathonWebUrl(slug))}
              testID={`hack.round.${r.id}.web`}
            />
          </View>
        ) : (
          <Text variant="caption" color="textSecondary" style={styles.roundWeb}>
            Register to submit.
          </Text>
        )
      ) : null}
    </View>
  );
}

/** Prototype `.stg`: 2 columns of a 6px bar (done green, current orange), label, date. */
function Stages({ stages }: { stages: HackStage[] }) {
  const styles = useStyles();
  return (
    <View style={styles.stg}>
      {stages.map(st => (
        <View
          key={st.title}
          style={styles.stgItem}
          accessible
          accessibilityLabel={`${st.title}, ${st.detail}, ${
            st.state === 'done'
              ? 'done'
              : st.state === 'now'
              ? 'happening now'
              : 'coming up'
          }`}
        >
          <View
            style={[
              styles.stgBar,
              st.state === 'done' && styles.stgDone,
              st.state === 'now' && styles.stgNow,
            ]}
          />
          <Text style={styles.stgLabel}>{st.title}</Text>
          <Text variant="caption" color="textSecondary">
            {st.detail}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.xs, paddingBottom: t.space.xxl },
  gap: { gap: t.space.md },
  blocks: { gap: 18 },
  sub: { marginTop: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  sec: { marginBottom: 14 },
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  tip: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: { marginBottom: 6 },
  facts: { marginTop: 12, gap: 8 },
  fact: { flexDirection: 'row', gap: 12, alignItems: 'baseline' },
  factLabel: { width: 120 },
  rules: { marginTop: 14 },
  lrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  stmt: { paddingVertical: 14, paddingHorizontal: 4, gap: 6 },
  stmtHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  body: { marginTop: 2 },
  change: {
    marginTop: 4,
    padding: 10,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.surfaceMuted,
    gap: 2,
  },
  resource: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  barGap: { marginTop: 4 },
  side: { minWidth: 96, alignItems: 'flex-end' },
  sideGap: { marginTop: 4 },
  right: { textAlign: 'right' },
  round: { paddingVertical: 14, paddingHorizontal: 4 },
  roundHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  roundWeb: { marginTop: 10, gap: 8, alignItems: 'flex-start' },
  ico: {
    width: 36,
    height: 36,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { padding: 20, textAlign: 'center' },
  // .stg: 2 columns, 8 gap; each item 6 gap
  stg: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 8 },
  stgItem: { width: '48%', flexGrow: 1, flexBasis: '45%', gap: 6 },
  stgBar: {
    height: 6,
    borderRadius: 6,
    backgroundColor: t.colors.surfaceMuted,
  },
  stgDone: { backgroundColor: t.colors.success },
  stgNow: { backgroundColor: t.colors.primary },
  stgLabel: {
    ...t.typography.captionStrong,
    color: t.colors.textSecondary,
  },
  flex: { flex: 1 },
}));
