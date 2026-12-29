import React, { useEffect, useMemo, useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ClipboardCheck, Info } from 'lucide-react-native';
import { View } from 'react-native';
import { getErrorMessage } from '@services/api';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles } from '@theme';
import {
  Card,
  EmptyState,
  ErrorState,
  HeaderBar,
  Screen,
  Skeleton,
  Text,
  toast,
} from '@ui';
import { assessmentsApi } from '../../api/assessments.api';
import {
  AssessmentCard,
  type CardState,
} from '../../components/AssessmentCard';
import { CompletedRow } from '../../components/CompletedRow';
import { SegmentTabs, useProto } from '../../components/proto';
import { ResultDialog } from '../../components/ResultDialog';
import { StartRulesDialog } from '../../components/StartRulesDialog';
import { useAssessments } from '../../hooks/useAssessments';
import { useResult } from '../../hooks/useResult';
import type {
  Assessment,
  CompletedAssessment,
} from '../../models/assessments.types';
import { selectAttempts } from '../../store/assessments.selectors';
import { attemptLoaded } from '../../store/assessments.slice';

type Tab = 'todo' | 'completed';
/** `{ tab }` is passed by the attempt's "See completed". Mirrors RootStackParamList['Assessments']. */
type Route = RouteProp<
  Record<'Assessments', { tab?: Tab } | undefined>,
  'Assessments'
>;

/** Assessments (prototype `assess`; opened from Learn, Today, notifications and the avatar menu): To do / Completed, start rules, released results. */
export function AssessmentsScreen() {
  const styles = useStyles();
  const p = useProto();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const attempts = useAppSelector(selectAttempts);
  const { data, loading, failed, error, retry, refresh, refreshing } =
    useAssessments();
  const asked = useRoute<Route>().params?.tab;
  const [tab, setTab] = useState<Tab>(asked ?? 'todo');
  useEffect(() => {
    if (asked) setTab(asked);
  }, [asked]);
  const [starting, setStarting] = useState<Assessment | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const result = useResult(resultId);

  const [beginning, setBeginning] = useState<string | null>(null);

  const stateOf = (a: Assessment): CardState => {
    const local = attempts[a.id];
    if (local) return local.submittedAt != null ? 'submitted' : 'inProgress';
    return a.inProgress ? 'inProgress' : 'notStarted';
  };

  /** Papers submitted in this app show on top until the faculty releases them. */
  const completed = useMemo<CompletedAssessment[]>(() => {
    if (!data) return [];
    const submitted = data.todo
      .filter(a => attempts[a.id]?.submittedAt != null)
      .map(a => ({
        id: `sub-${a.id}`,
        title: a.title,
        date: 'Today',
        result: 'Result not released yet',
        note: 'Your faculty publishes results soon',
        tone: 'warning' as const,
        resultId: null,
      }));
    return [...submitted, ...data.completed];
  }, [data, attempts]);

  /** Opened by a link with the app closed (istquest://assessments), nothing is behind it. */
  const leave = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main');
  const open = (a: Assessment) =>
    navigation.navigate('AssessmentAttempt', {
      assessmentId: a.id,
      ...(a.diagnostic ? { diagnostic: true } : null),
    });

  /**
   * Starts the attempt on the server (or resumes the open one, e.g. started
   * on another device), then opens the paper.
   */
  const begin = async (a: Assessment) => {
    if (beginning) return;
    setBeginning(a.id);
    try {
      const s = await assessmentsApi.start(a.id);
      dispatch(
        attemptLoaded({
          id: a.id,
          attemptId: s.attemptId,
          endsAt: s.endsAt,
          answers: s.answers,
          submitted: s.submitted,
          now: Date.now(),
        }),
      );
      setStarting(null);
      open(a);
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'bottom' });
    } finally {
      setBeginning(null);
    }
  };

  const body = () => {
    if (loading) {
      return (
        <View style={styles.list} testID="assess.loading">
          <Skeleton height={230} radius={10} />
          <Skeleton height={230} radius={10} />
        </View>
      );
    }
    if (failed || !data) {
      return (
        <ErrorState
          title="Couldn't load your assessments"
          message={error}
          onRetry={retry}
        />
      );
    }
    if (tab === 'todo') {
      return data.todo.length === 0 ? (
        <Card style={p.card}>
          <EmptyState
            icon={ClipboardCheck}
            title="Nothing to take right now"
            message="New checkpoints and level tests show up here when they open."
          />
        </Card>
      ) : (
        <View style={styles.list}>
          {data.todo.map(a => (
            <AssessmentCard
              key={a.id}
              assessment={a}
              state={stateOf(a)}
              onStart={() => setStarting(a)}
              onContinue={() => (attempts[a.id] ? open(a) : begin(a))}
              onRemind={() =>
                toast.success("We'll remind you 1 day and 1 hour before", {
                  placement: 'bottom',
                })
              }
              onLocked={() =>
                navigation.navigate(
                  'Main',
                  {
                    screen: 'LearnTab',
                    params: {
                      screen: 'Learn',
                      params: { skillId: a.skillId ?? undefined },
                    },
                  },
                  { pop: true },
                )
              }
            />
          ))}
        </View>
      );
    }
    return completed.length === 0 ? (
      <Card style={p.card}>
        <EmptyState
          icon={ClipboardCheck}
          title="No completed assessments yet"
          message="Papers you submit show here, with results once your faculty releases them."
        />
      </Card>
    ) : (
      <Card style={p.card} testID="assess.completed">
        {completed.map((c, i) => (
          <CompletedRow
            key={c.id}
            item={c}
            divider={i > 0}
            onView={() => setResultId(c.resultId)}
            onLevels={() => navigation.navigate('Diagnostic')}
          />
        ))}
      </Card>
    );
  };

  return (
    <Screen
      edges={['top']}
      header={<HeaderBar title="Assessments" onBack={leave} variant="page" />}
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={refresh}
      testID="assess.screen"
    >
      <View style={styles.devWrap}>
        <Text variant="body" color="textSecondary">
          Checkpoints, semester assessments and level tests. Answers save
          automatically, and if you lose connection you come back to exactly the
          same paper.
        </Text>
        <View
          style={styles.note}
          accessibilityRole="summary"
          testID="assess.note"
        >
          <View style={styles.noteIcon}>
            <Info size={18} color="#2F6BD8" />
          </View>
          <View style={p.sp}>
            <Text variant="bodyStrong" style={styles.noteTitle}>
              Good to know
            </Text>
            <Text variant="body" color="textBody" style={styles.noteText}>
              Some IST Hire opportunities use these same tests, and each
              opportunity sets its own rules. You never need a Quest result to
              join Build & Earn, RUN or Launchpad.
            </Text>
          </View>
        </View>
        <SegmentTabs
          tabs={[
            { key: 'todo', label: 'To do' },
            { key: 'completed', label: 'Completed' },
          ]}
          active={tab}
          onChange={setTab}
          testID="assess.tabs"
        />
        {body()}
      </View>

      <StartRulesDialog
        visible={starting != null}
        title={starting?.title ?? ''}
        rules={starting?.rules ?? []}
        onClose={() => setStarting(null)}
        starting={beginning != null}
        onStart={() => {
          if (starting) begin(starting);
        }}
      />
      <ResultDialog
        resultId={resultId}
        result={result.data}
        loading={result.loading}
        error={result.failed ? result.error : null}
        onRetry={result.retry}
        onClose={() => setResultId(null)}
        onNext={target => {
          setResultId(null);
          if (target === 'learn') {
            navigation.navigate(
              'Main',
              {
                screen: 'LearnTab',
                params: { screen: 'Learn', params: { skillId: 'python' } },
              },
              { pop: true },
            );
          } else {
            navigation.navigate(
              'Main',
              { screen: 'PracticeTab' },
              { pop: true },
            );
          }
        }}
      />
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { gap: 20, paddingTop: 16, paddingBottom: 48 },
  devWrap: { gap: 20 },
  list: { gap: 18 },
  /** `.ninfo`: light-blue note with a white round icon */
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: t.radii.lg,
    backgroundColor: t.isDark ? t.colors.infoSoft : '#EFF5FF',
    borderWidth: 1,
    borderColor: t.isDark ? t.colors.border : '#CFE0FB',
  },
  noteIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.isDark ? t.colors.border : '#CFE0FB',
  },
  noteTitle: {
    marginTop: 5,
    color: t.isDark ? t.colors.infoText : '#1E4FA8',
  },
  noteText: { marginTop: 3 },
}));
