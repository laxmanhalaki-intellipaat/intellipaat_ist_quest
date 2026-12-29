import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ExternalLink, FileText, Trophy, Upload } from 'lucide-react-native';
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
  HeaderBar,
  ProgressBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { HackRegisterCard } from '../../components/HackRegisterCard';
import { HackTeamCard } from '../../components/HackTeamCard';
import { SectionTitle } from '../../components/SectionTitle';
import { tagStyle } from '../../components/tagStyle';
import { Timeline } from '../../components/Timeline';
import { useHackathon } from '../../hooks/useHackathon';
import type {
  Hackathon,
  HackRound,
  HackStatement,
} from '../../models/compete.types';
import { hackathonWebUrl } from '../../utils/compete';

/**
 * Hackathon hub (prototype `hack`) on GET /quest/hackathons/{id or slug}:
 * how it runs, problem statements, rules, overview, rounds, awards, then the
 * team and registration.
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
      header={
        <HeaderBar
          variant="page"
          title="Hackathon"
          onBack={navigation.goBack}
          testID="hack.header"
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
  const pick = h.registered ? h.registration?.statementId ?? null : chosen;
  const canPick = !h.registered && h.canRegister;

  return (
    <View>
      <View style={styles.tags}>
        <Chip label={h.kindLabel} style={tagStyle} />
        <Chip label={h.mode} tone="secondary" style={tagStyle} />
        <Chip
          label={h.status.label}
          tone={h.status.tone}
          style={tagStyle}
          testID="hack.status"
        />
      </View>
      <Text variant="display" accessibilityRole="header" testID="hack.title">
        {h.title}
      </Text>
      <Text variant="body" color="textSecondary" style={styles.sub}>
        {h.intro}
      </Text>

      {h.stages.length > 1 ? (
        <>
          <SectionTitle title="How it runs" />
          <Card testID="hack.stages">
            <Timeline steps={h.stages} testID="hack.stages.steps" />
          </Card>
        </>
      ) : null}

      <SectionTitle title={canPick ? 'Pick a problem' : 'Problems'} />
      <Card testID="hack.problems">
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

      {h.rules ? (
        <>
          <SectionTitle title="Rules" />
          <Card testID="hack.rules">
            <Text variant="body" color="textBody">
              {h.rules}
            </Text>
          </Card>
        </>
      ) : null}

      <SectionTitle title="About" />
      <Card testID="hack.overview">
        {h.description ? (
          <Text variant="body" color="textBody">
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
      </Card>

      {h.tracks.length > 0 ? (
        <>
          <SectionTitle title="Tracks" />
          <Card testID="hack.tracks">
            {h.tracks.map((t, i) => (
              <View
                key={t.id}
                style={[styles.lrow, i < h.tracks.length - 1 && styles.divider]}
              >
                <View style={styles.flex}>
                  <Text variant="cardTitle">{t.title}</Text>
                  {t.description ? (
                    <Text variant="caption" color="textSecondary">
                      {t.description}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle title="Your submission" note="Locks at each deadline" />
      <Card testID="hack.submission">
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

      {h.awards.length > 0 ? (
        <>
          <SectionTitle title="Awards" />
          <Card testID="hack.awards">
            {h.awards.map((a, i) => (
              <View
                key={`${a.title}-${i}`}
                style={[styles.lrow, i < h.awards.length - 1 && styles.divider]}
              >
                <View style={styles.ico}>
                  <Trophy size={16} color={colors.secondary} strokeWidth={2} />
                </View>
                <View style={styles.flex}>
                  <Text variant="cardTitle">{a.title}</Text>
                  {a.detail ? (
                    <Text variant="caption" color="textSecondary">
                      {a.detail}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {/* last, as in the design: pick a problem, form the team, then register */}
      <View style={styles.actions}>
        {team}
        {register}
      </View>
    </View>
  );
}

/** Title and one line, seats bar and "12 of 15 teams"; Choose / Full on the right. */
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
          <Text variant="cardTitle">{p.title}</Text>
          <Text
            variant="caption"
            color="textSecondary"
            numberOfLines={open ? undefined : 1}
          >
            {p.body}
          </Text>
          {p.fill != null ? (
            <View style={styles.bar}>
              <ProgressBar
                value={p.fill}
                tone={p.full ? 'primary' : 'secondary'}
                width="100%"
                height={8}
                accessibilityLabel={p.capacityLabel}
              />
            </View>
          ) : null}
          <Text
            variant="caption"
            color="textSecondary"
            testID={`hack.problem.${p.id}.capacity`}
          >
            {p.capacityLabel}
          </Text>
        </View>
        {mine ? (
          <Chip
            label="Your pick"
            tone="success"
            style={[tagStyle, styles.side]}
            testID={`hack.problem.${p.id}.chosen`}
          />
        ) : p.full ? (
          <Chip
            label="Full"
            tone="warning"
            style={[tagStyle, styles.side]}
            testID={`hack.problem.${p.id}.full`}
          />
        ) : canPick && p.canChoose ? (
          <Button
            label="Choose"
            size="sm"
            variant="outline"
            onPress={onChoose}
            style={styles.side}
            testID={`hack.problem.${p.id}.choose`}
          />
        ) : null}
      </View>
      {p.versionNote ? (
        <View style={styles.change} testID={`hack.problem.${p.id}.version`}>
          <Text variant="captionStrong">{p.versionNote}</Text>
          {p.changeNote && open ? (
            <Text variant="caption" color="textSecondary">
              {p.changeNote}
            </Text>
          ) : null}
        </View>
      ) : null}
      {open ? (
        <>
          <Text variant="caption" color="textSecondary">
            {[p.code, p.track ?? (p.openInnovation ? 'Any track' : '')]
              .filter(Boolean)
              .join(' · ')}
          </Text>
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
        </>
      ) : null}
      <Touchable
        onPress={() => setOpen(o => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${open ? 'Show less' : 'Read more'}: ${p.title}`}
        hitSlop={8}
        testID={`hack.problem.${p.id}.more`}
      >
        <Text variant="captionStrong" color="textLink">
          {open ? 'Show less' : 'Read more'}
        </Text>
      </Touchable>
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

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.lg, paddingBottom: t.space.xxl },
  gap: { gap: t.space.md },
  sub: { marginTop: 2 },
  actions: { gap: t.space.md, marginTop: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  facts: { marginTop: t.space.md, gap: t.space.sm },
  fact: { flexDirection: 'row', gap: 12, alignItems: 'baseline' },
  factLabel: { width: 120 },
  lrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  stmt: { paddingVertical: t.space.md, gap: 6 },
  stmtHead: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  change: {
    paddingVertical: 6,
    paddingHorizontal: 10,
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
  bar: { marginTop: 6, marginBottom: 2 },
  side: { alignSelf: 'center' },
  round: { paddingVertical: 10 },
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
  flex: { flex: 1 },
}));
