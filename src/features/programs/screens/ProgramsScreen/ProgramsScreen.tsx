import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight } from 'lucide-react-native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { layout, radii, typography } from '@theme';
import {
  Button,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { FaqSection } from '../../components/FaqSection';
import { GsocView } from '../../components/GsocView';
import { HowItWorks } from '../../components/HowItWorks';
import { IcpcView } from '../../components/IcpcView';
import { BackButton, PageHead } from '../../components/PageHead';
import { ProgramCard } from '../../components/ProgramCard';
import { PROGRAM_ICONS } from '../../components/programIcons';
import { ProgramIconTile } from '../../components/ProgramIconTile';
import { P, S, T } from '../../components/proto';
import { usePrograms } from '../../hooks/usePrograms';
import type { AudienceFilter, Program } from '../../models/programs.types';
import { filterPrograms, myPrograms } from '../../utils/programFilters';

const FILTERS: [AudienceFilter, string][] = [
  ['all', 'All'],
  ['student', 'College students'],
  ['professional', 'Working professionals'],
  ['flexible', 'Evenings and weekends'],
];

const INTRO =
  'Mentored tracks for college students and working professionals. Learn by doing real work, a few hours a week, with a mentor who reviews everything you submit.';

/**
 * Programs (prototype V.programs; opened from the avatar menu, Today,
 * notifications and mentor threads): Explore (continue banner, filters,
 * program cards, FAQ) and My program (GSoC dashboard / the ICPC page). A card
 * opens the Program screen (details, apply, my application).
 */
export function ProgramsScreen() {
  const navigation = useNavigation();
  const q = usePrograms();
  const devScroll = useDevScroll();
  const [tab, setTab] = useState<'explore' | 'mine'>('explore');
  const [filter, setFilter] = useState<AudienceFilter>('all');
  const [mineId, setMineId] = useState('gsoc');

  const programs = q.data?.programs ?? [];
  const enrolled = programs.find(p => p.status === 'enrolled');
  const pills = minePills(programs);

  const openMine = (id: string) => {
    setMineId(id);
    setTab('mine');
  };
  /** Opened by a link with the app closed (istquest://github), nothing is behind it. */
  const leave = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main');
  const openProgram = (p: Program) =>
    navigation.navigate('Program', { programId: String(p.sourceId ?? p.id) });
  /** In the program or in selection: My program (GSoC / ICPC); else the Program screen. */
  const primary = (p: Program) => {
    const pill = pills.find(x => x.program.kind === p.kind);
    if (p.status && pill) openMine(pill.key);
    else openProgram(p);
  };

  let body;
  if (q.loading) {
    body = (
      <View style={styles.grid} testID="programs.loading">
        <Skeleton height={90} radius={radii.lg} />
        <Skeleton height={230} radius={radii.lg} />
        <Skeleton height={230} radius={radii.lg} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load programs"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="programs.error"
        />
      </View>
    );
  } else if (tab === 'explore') {
    const list = filterPrograms(programs, filter);
    body = (
      <>
        {enrolled ? (
          <View style={styles.cont} testID="programs.continue">
            <View style={styles.contTop}>
              <View style={styles.contIcon}>
                <ContinueIcon program={enrolled} />
              </View>
              <View style={S.flex}>
                <Text style={[T.h2, styles.onPurple]}>
                  Continue: {enrolled.title}
                </Text>
                <Text style={[T.sm, styles.onPurpleMut]}>
                  Week {enrolled.week} of {enrolled.weeks} ·{' '}
                  {q.data.continueNote}
                </Text>
              </View>
            </View>
            <Button
              label="Continue"
              trailingIcon={ArrowRight}
              onPress={() => openMine(enrolled.id)}
              testID="programs.continue.open"
            />
          </View>
        ) : null}

        <View style={styles.listHead}>
          <Text style={T.h2}>All programs</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chips}
            testID="programs.filters"
          >
            {FILTERS.map(([key, label]) => {
              const on = key === filter;
              return (
                <Touchable
                  key={key}
                  onPress={() => setFilter(key)}
                  accessibilityState={{ selected: on }}
                  style={[styles.chip, on && styles.chipOn]}
                  testID={`programs.filter.${key}`}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>
                    {label}
                  </Text>
                </Touchable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.grid}>
          {list.length === 0 ? (
            <Text style={[T.sm, T.mut]}>
              No programs match this filter yet.
            </Text>
          ) : (
            list.map(p => (
              <ProgramCard
                key={p.id}
                program={p}
                onDetails={() => openProgram(p)}
                onPrimary={() => primary(p)}
              />
            ))
          )}
        </View>

        <FaqSection
          faqs={q.data.faqs}
          onAskMentor={() => navigation.navigate('Mentor')}
        />
      </>
    );
  } else {
    const current = pills.find(x => x.key === mineId) ?? pills[0];
    body = (
      <>
        <View style={styles.pills}>
          {pills.map(({ key, program: p, label }) => {
            const on = key === current?.key;
            return (
              <Touchable
                key={key}
                onPress={() => setMineId(key)}
                accessibilityState={{ selected: on }}
                style={[styles.pill, on && styles.pillOn]}
                testID={`programs.mine.${key}`}
              >
                <ProgramIconTile program={p} small />
                <Text style={[styles.pillText, on && styles.pillTextOn]}>
                  {label}
                </Text>
              </Touchable>
            );
          })}
        </View>
        {current?.key === 'icpc' ? <IcpcView /> : <GsocView />}
      </>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        tab === 'mine' ? (
          <BackButton
            label="All programs"
            onPress={() => setTab('explore')}
            testID="programs.allPrograms"
          />
        ) : (
          <BackButton label="Back" onPress={leave} testID="programs.back" />
        )
      }
      testID="programs.screen"
    >
      <ScrollView
        key={q.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          q.data ? (
            <RefreshControl
              refreshing={q.refreshing}
              onRefresh={q.refresh}
              tintColor={P.or}
              colors={[P.or]}
            />
          ) : undefined
        }
      >
        <PageHead
          title="Programs"
          intro={INTRO}
          right={tab === 'explore' ? <HowItWorks /> : undefined}
        />
        {body}
      </ScrollView>
    </Screen>
  );
}

/**
 * My program pills: the GSoC cohort I'm in (or in selection for), and one
 * ICPC pill (the ICPC page covers every cohort) when there is an ICPC program.
 */
function minePills(programs: Program[]) {
  const pills: { key: string; program: Program; label: string }[] = [];
  const gsoc =
    programs.find(p => p.kind === 'gsoc' && p.status === 'enrolled') ??
    myPrograms(programs).find(p => p.kind === 'gsoc');
  if (gsoc) pills.push({ key: gsoc.id, program: gsoc, label: gsoc.title });
  const icpc = programs.find(p => p.kind === 'icpc');
  if (icpc) pills.push({ key: 'icpc', program: icpc, label: 'ICPC' });
  return pills;
}

/** White line icon on the purple banner (prototype .pg-cont .pg-ic). */
function ContinueIcon({ program }: { program: Program }) {
  const Icon = PROGRAM_ICONS[program.icon];
  return <Icon size={20} color={P.card} />;
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 48 },
  grid: { gap: 18 },
  // prototype .pg-cont: #5B55DD (+ a soft wave image); shared card radius and padding
  cont: {
    gap: 18,
    paddingVertical: layout.cardPaddingY,
    paddingHorizontal: layout.cardPaddingX,
    backgroundColor: '#5B55DD',
    borderRadius: radii.lg,
    boxShadow: '0px 3px 15px rgba(84, 48, 255, 0.10)',
    marginBottom: 20,
  },
  contTop: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  contIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onPurple: { color: P.card },
  onPurpleMut: { color: 'rgba(255, 255, 255, 0.85)', marginTop: 4 },
  listHead: { gap: 12, marginBottom: 14 },
  // one row that scrolls sideways, out to the screen edges
  chipsScroll: { marginHorizontal: -16 },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: P.or2, borderColor: P.chipOnBorder },
  chipText: { ...typography.tab, color: P.ink2 },
  chipTextOn: { color: P.or },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
  },
  pillOn: {
    borderColor: P.or,
    borderWidth: 2,
    paddingLeft: 7,
    paddingRight: 13,
  },
  pillText: { ...typography.cardTitle, color: P.ink2 },
  pillTextOn: { color: P.ink },
});
