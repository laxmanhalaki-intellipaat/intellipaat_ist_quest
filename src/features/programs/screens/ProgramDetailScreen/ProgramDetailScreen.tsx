import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  CalendarDays,
  Clock,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openExternal } from '@services/links/openLink';
import { radii } from '@theme';
import {
  Button,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  toast,
  useDevScroll,
} from '@ui';
import { programsApi } from '../../api/programs.api';
import {
  ApplicationCard,
  ApplyForm,
} from '../../components/detail/ApplicationCards';
import { SectionCard } from '../../components/detail/common';
import { GithubCard } from '../../components/detail/GithubCard';
import { InterviewCard } from '../../components/detail/InterviewCard';
import { MilestonesCard } from '../../components/detail/MilestonesCard';
import { PullRequestsCard } from '../../components/detail/PullRequestsCard';
import { ReviewsCard } from '../../components/detail/ReviewsCard';
import { WeeklyReportsCard } from '../../components/detail/WeeklyReportsCard';
import { BackButton, PageHead } from '../../components/PageHead';
import { P, ProtoAvatar, S, T, Tag } from '../../components/proto';
import { Stages } from '../../components/Stages';
import type { ProgramDetail } from '../../models/programs.types';

type Params = { programId: string };

/** A program (GET /quest/programs/{id}): details, stages, applying, and the mentee's work. */
export function ProgramDetailScreen() {
  const navigation = useNavigation();
  const { programId } = useRoute().params as Params;
  const q = useAsyncData(() => programsApi.getProgram(programId), [programId]);
  const devScroll = useDevScroll();

  let body;
  if (q.loading) {
    body = (
      <View style={styles.stack} testID="program.loading">
        <Skeleton height={80} width="80%" />
        <Skeleton height={160} radius={radii.lg} />
        <Skeleton height={220} radius={radii.lg} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load this program"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="program.error"
        />
      </View>
    );
  } else {
    const d = q.data;
    body = (
      <ProgramBody
        program={d}
        onApply={async answers => {
          await programsApi.apply(programId, answers);
          toast.success('Application sent');
          await q.refresh();
        }}
        onReport={async input => {
          await programsApi.submitReport(programId, input);
          toast.success('Report sent. Your mentor will review it');
          await q.refresh();
        }}
        onAddPr={async (url, title) => {
          await programsApi.addPullRequest(programId, url, title);
          toast.success('Added. Waiting for your mentor to check it');
          await q.refresh();
        }}
        onRespond={async (reviewId, response, text) => {
          await programsApi.respondToReview(reviewId, response, text);
          toast.success('Response sent');
          await q.refresh();
        }}
      />
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <BackButton
          label="Programs"
          onPress={navigation.goBack}
          testID="program.back"
        />
      }
      testID="program.screen"
    >
      <ScrollView
        key={q.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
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
        {body}
      </ScrollView>
    </Screen>
  );
}

type BodyProps = {
  program: ProgramDetail;
  onApply: React.ComponentProps<typeof ApplyForm>['onSubmit'];
  onReport: React.ComponentProps<typeof WeeklyReportsCard>['onSubmit'];
  onAddPr: React.ComponentProps<typeof PullRequestsCard>['onAdd'];
  onRespond: React.ComponentProps<typeof ReviewsCard>['onRespond'];
};

function ProgramBody({
  program: d,
  onApply,
  onReport,
  onAddPr,
  onRespond,
}: BodyProps) {
  const facts: [LucideIcon, string][] = [
    [CalendarDays, d.dates],
    [Clock, d.applyNote],
    [Users, d.seats ?? ''],
  ].filter((f): f is [LucideIcon, string] => !!f[1]);
  return (
    <>
      <View testID="program.head">
        <PageHead
          title={d.title}
          intro={[d.typeLabel, d.season].filter(Boolean).join(' · ')}
          right={
            <View>
              <Tag
                label={d.statusLabel}
                tone={d.tone}
                testID="program.status"
              />
            </View>
          }
        />
      </View>

      <View style={styles.stack}>
        <View style={[S.card, S.pad, styles.about]} testID="program.about">
          <View style={styles.facts}>
            {facts.map(([Icon, text]) => (
              <View key={text} style={styles.fact}>
                <Icon size={15} color={P.muted} strokeWidth={2} />
                <Text style={[T.sm, T.ink2, S.flex]}>{text}</Text>
              </View>
            ))}
          </View>
          {d.description ? (
            <Text style={[T.sm, T.mut]}>{d.description}</Text>
          ) : null}
        </View>

        {d.stages.length ? (
          <SectionCard title="Selection stages" testID="program.stages">
            <Stages stages={d.stages} testID="program.stages.list" />
          </SectionCard>
        ) : null}

        {d.kind === 'icpc' && d.interviewOpen ? (
          <InterviewCard cohortId={d.id} />
        ) : null}

        {d.application ? <ApplicationCard application={d.application} /> : null}
        {d.canApply ? (
          <ApplyForm questions={d.questions} onSubmit={onApply} />
        ) : !d.application && d.applyState !== 'open' ? (
          <Button
            label={
              d.applyState === 'later'
                ? 'Applications not open yet'
                : 'Applications closed'
            }
            disabled
            onPress={() => {}}
            testID="program.applyClosed"
          />
        ) : null}

        {d.isMentee ? (
          <>
            {d.mentor ? (
              <View
                style={[S.card, S.pad, S.row, styles.gap14]}
                testID="program.mentor"
              >
                <ProtoAvatar initials={d.mentor.initials} />
                <View style={S.flex}>
                  <Text style={T.itemTitle}>{d.mentor.name}</Text>
                  <Text style={[T.xs, T.mut]}>
                    {['Your mentor', d.mentor.since]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </View>
            ) : null}
            <MilestonesCard milestones={d.milestones} />
            <WeeklyReportsCard
              weeks={d.reportWeeks}
              reports={d.reports}
              canReport={d.canReport}
              onSubmit={onReport}
            />
            <ReviewsCard reviews={d.reviews} onRespond={onRespond} />
            {d.kind === 'gsoc' ? (
              <>
                <PullRequestsCard
                  pullRequests={d.pullRequests}
                  canAdd={d.canAddPullRequest}
                  onAdd={onAddPr}
                  onOpen={url => openExternal(url)}
                />
                <GithubCard />
              </>
            ) : null}
          </>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 48 },
  stack: { gap: 18 },
  about: { gap: 14 },
  facts: { gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gap14: { gap: 14 },
});
