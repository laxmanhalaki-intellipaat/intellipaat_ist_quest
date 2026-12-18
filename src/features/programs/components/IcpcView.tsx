import React from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronRight,
  ExternalLink,
  Info,
  RotateCcw,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openLink } from '@services/links/openLink';
import { radii, typography } from '@theme';
import { Button, ErrorState, Skeleton, Text, Touchable } from '@ui';
import { programsApi } from '../api/programs.api';
import type { IcpcOverview } from '../models/programs.types';
import { SectionCard } from './detail/common';
import { P, S, T, Tag } from './proto';

/**
 * The ICPC page of the web app (GET /quest/icpc): eligibility banner, my
 * stats, cohorts, teams, contests, problems to upsolve, official events.
 */
export function IcpcView() {
  const navigation = useNavigation();
  const q = useAsyncData(programsApi.getIcpc);

  if (q.loading) {
    return (
      <Skeleton height={320} radius={radii.lg} testID="programs.icpc.loading" />
    );
  }
  if (q.failed || !q.data) {
    return (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load ICPC"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="programs.icpc.error"
        />
      </View>
    );
  }
  const d: IcpcOverview = q.data;
  const openProgram = (programId: string) =>
    navigation.navigate('Program', { programId });

  return (
    <View style={styles.stack} testID="programs.icpc">
      {!d.isIcpcStudent ? (
        <View style={styles.banner} testID="programs.icpc.banner">
          <Info size={18} color={P.pu} />
          <Text style={[T.sm, S.flex]}>
            You're not in the ICPC track yet. You can still practise here and
            apply to a cohort below.
          </Text>
        </View>
      ) : null}

      <View style={[S.card, S.pad, styles.stats]} testID="programs.icpc.stats">
        {d.stats.map(s => (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={[T.xs, T.mut]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <SectionCard title="Cohorts" testID="programs.icpc.cohorts">
        {d.cohorts.length === 0 ? (
          <Text style={[T.sm, T.mut]}>No ICPC cohorts are open right now.</Text>
        ) : null}
        {d.cohorts.map((c, i) => (
          <Touchable
            key={c.id}
            onPress={() => openProgram(c.id)}
            style={[styles.item, i > 0 && S.listDivider]}
            testID={`programs.icpc.cohort.${c.id}`}
          >
            <View style={[S.row, styles.gap10]}>
              <Text style={[T.itemTitle, S.flex]}>{c.title}</Text>
              <Tag label={c.statusLabel} tone={c.tone} />
            </View>
            <Text style={[T.xs, T.mut]}>
              {[
                c.season && `Season ${c.season}`,
                c.closes,
                c.mentor && `Mentor ${c.mentor}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {c.stages ? <Text style={[T.xs, T.ink2]}>{c.stages}</Text> : null}
            {c.canApply ? (
              <Button
                label="Apply"
                size="sm"
                onPress={() => openProgram(c.id)}
                style={styles.start}
                testID={`programs.icpc.cohort.${c.id}.apply`}
              />
            ) : !c.applied && c.applyState !== 'open' ? (
              <Button
                label={
                  c.applyState === 'later'
                    ? 'Applications open soon'
                    : 'Applications closed'
                }
                size="sm"
                disabled
                onPress={() => {}}
                style={styles.start}
                testID={`programs.icpc.cohort.${c.id}.closed`}
              />
            ) : null}
          </Touchable>
        ))}
      </SectionCard>

      <SectionCard title="My teams" testID="programs.icpc.teams">
        {d.teams.length === 0 ? (
          <Text style={[T.sm, T.mut]}>You're not in a team yet.</Text>
        ) : null}
        {d.teams.map((t, i) => (
          <View
            key={t.id}
            style={[styles.row, i > 0 && S.listDivider]}
            testID={`programs.icpc.team.${t.id}`}
          >
            <Text style={T.itemTitle}>{t.name}</Text>
            <Text style={[T.xs, T.mut]}>{t.line}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard title="My contests" testID="programs.icpc.contests">
        {d.contests.length === 0 ? (
          <Text style={[T.sm, T.mut]}>No contests yet.</Text>
        ) : null}
        {d.contests.map((c, i) => (
          <Touchable
            key={c.id}
            onPress={() =>
              c.final
                ? navigation.navigate('ContestResults', { contestId: c.id })
                : navigation.navigate('ContestRoom', { contestId: c.id })
            }
            style={[S.lrow, i > 0 && S.listDivider]}
            testID={`programs.icpc.contest.${c.id}`}
          >
            <View style={S.flex}>
              <Text style={T.itemTitle}>{c.title}</Text>
              <Text style={[T.xs, T.mut]}>{c.line}</Text>
            </View>
            <ChevronRight size={20} color={P.ink} />
          </Touchable>
        ))}
      </SectionCard>

      <SectionCard
        title="Upsolve"
        right={
          d.upsolve.length ? (
            <Tag label={`${d.upsolve.length} to do`} tone="or" />
          ) : undefined
        }
        testID="programs.icpc.upsolve"
      >
        <Text style={[T.sm, T.mut, styles.intro]}>
          Problems you missed in past contests. Solving them now helps you
          learn; it never changes old scores.
        </Text>
        {d.upsolve.length === 0 ? (
          <Text style={[T.sm, T.mut]}>Nothing to upsolve right now.</Text>
        ) : null}
        {d.upsolve.map(u => (
          <Touchable
            key={u.id}
            onPress={() =>
              navigation.navigate('CodeLab', { problemId: u.problemId })
            }
            style={styles.pb}
            testID={`programs.icpc.upsolve.${u.id}`}
          >
            <View style={styles.lt}>
              <RotateCcw size={16} color={P.ink} />
            </View>
            <View style={S.flex}>
              <Text style={T.itemTitle}>{u.title}</Text>
              <Text style={[T.xs, T.mut]}>
                {[u.statusLabel, u.due].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <ChevronRight size={20} color={P.ink} />
          </Touchable>
        ))}
      </SectionCard>

      <SectionCard title="Official ICPC events" testID="programs.icpc.official">
        {d.official.length === 0 ? (
          <Text style={[T.sm, T.mut]}>No official events listed yet.</Text>
        ) : null}
        {d.official.map((o, i) => (
          <Touchable
            key={o.id}
            disabled={!o.url}
            onPress={() => {
              if (o.url) openLink(o.url);
            }}
            accessibilityRole="link"
            style={[S.lrow, i > 0 && S.listDivider]}
            testID={`programs.icpc.official.${o.id}`}
          >
            <View style={S.flex}>
              <Text style={T.itemTitle}>{o.title}</Text>
              <Text style={[T.xs, T.mut]}>
                {[o.line, o.deadline].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {o.url ? <ExternalLink size={18} color={P.ink} /> : null}
          </Touchable>
        ))}
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 18 },
  gap10: { gap: 10 },
  start: { alignSelf: 'flex-start', marginTop: 4 },
  banner: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: P.pu2,
  },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  stat: { width: '50%', gap: 2 },
  statValue: { ...typography.stat, color: P.ink },
  item: { paddingVertical: 12, gap: 4 },
  row: { paddingVertical: 10, gap: 2 },
  intro: { marginTop: -6, marginBottom: 8 },
  pb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: P.card,
  },
  lt: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: P.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
