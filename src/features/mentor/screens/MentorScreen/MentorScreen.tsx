import React, { useCallback, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { useAppDispatch } from '@store/hooks';
import { radii } from '@theme';
import {
  Card,
  ErrorState,
  HeaderBar,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
  toast,
  useDevScroll,
} from '@ui';
import { AskDrawer, type AskTask } from '../../components/AskDrawer';
import { MentorHead } from '../../components/MentorCards';
import { MeetingsCard, MilestonesCard } from '../../components/ProgramCards';
import { P, T } from '../../components/proto';
import {
  AssignmentRow,
  ThreadRow,
  type ThreadTab,
} from '../../components/ThreadList';
import { useMentor } from '../../hooks/useMentor';
import type { AskContext } from '../../models/mentor.types';
import { askQuestion, fetchMentor, sendReply } from '../../store/mentor.slice';
import { isClosed, openCounts } from '../../utils/threadStatus';

const SOMETHING_ELSE: AskContext = {
  key: 'other',
  title: 'Something else',
  subtitle: 'General question',
  threadId: null,
};

const A_TASK: AskContext = {
  key: 'task',
  title: 'A task',
  subtitle: 'About one of your open tasks',
  threadId: null,
};

const EMPTY: Record<ThreadTab, string> = {
  tasks: 'No tasks from your mentor yet.',
  questions: 'No questions yet.',
  faculty: 'No problems set by your faculty right now.',
};

/** "Tasks 2"; no number when nothing is open. */
const withCount = (label: string, n: number) => (n ? `${label} ${n}` : label);

/**
 * My mentor: mentor card, "Ask a question", meetings, milestones, then the
 * Tasks / Questions / From faculty tabs and the list. (The design's "Check-in notes" have no API yet, so they're not shown.)
 */
export function MentorScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const m = useMentor();
  const [tab, setTab] = useState<ThreadTab>('tasks');
  const [asking, setAsking] = useState(false);
  const devScroll = useDevScroll();
  // back from an assignment: its solved count may have changed
  const openedAssignment = useRef(false);
  const onReturn = useCallback(() => {
    if (openedAssignment.current) dispatch(fetchMentor({ force: true }));
    openedAssignment.current = false;
  }, [dispatch]);
  useRefreshOnReturn(onReturn, 'mentor');

  let body;
  if (m.loading) {
    body = (
      <View style={styles.stack} testID="mentor.loading">
        <Skeleton height={110} radius={radii.lg} />
        <Skeleton height={190} radius={radii.lg} />
        <Skeleton height={260} radius={radii.lg} />
      </View>
    );
  } else if (m.failed || !m.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your mentor"
          message={m.error ?? 'Check your connection and try again.'}
          onRetry={m.retry}
          testID="mentor.error"
        />
      </Card>
    );
  } else {
    const d = m.data;
    const list = d.threads.filter(t =>
      tab === 'tasks' ? t.type === 'task' : t.type === 'question',
    );
    const counts = openCounts(d.threads);
    const openAssignments = d.assignments.filter(a => !a.done).length;
    const rows =
      tab === 'faculty'
        ? d.assignments.map(a => (
            <AssignmentRow
              key={a.id}
              assignment={a}
              onPress={() => {
                openedAssignment.current = true;
                navigation.navigate('Assignment', {
                  assignmentId: a.id,
                  backLabel: 'My mentor',
                });
              }}
            />
          ))
        : list.map(t => (
            <ThreadRow
              key={t.id}
              thread={t}
              onPress={() =>
                navigation.navigate('MentorThread', { threadId: t.id })
              }
            />
          ));
    const openTasks: AskTask[] = d.threads
      .filter(t => t.type === 'task' && !isClosed(t))
      .map(t => ({ threadId: t.id, title: t.title }));
    body = (
      <>
        <MentorHead mentor={d.mentor} onAsk={() => setAsking(true)} />
        {d.meetings.length > 0 && <MeetingsCard meetings={d.meetings} />}
        {d.milestones.length > 0 && (
          <MilestonesCard milestones={d.milestones} />
        )}
        <SegmentedControl
          fullWidth
          segments={[
            { key: 'tasks', label: withCount('Tasks', counts.tasks) },
            {
              key: 'questions',
              label: withCount('Questions', counts.questions),
            },
            {
              key: 'faculty',
              label: withCount('From faculty', openAssignments),
            },
          ]}
          active={tab}
          onChange={setTab}
          testID="mentor.tabs"
        />
        <Card clip testID="mentor.threads">
          {rows.length === 0 ? (
            <Text style={[T.sm, T.mut, styles.empty]}>{EMPTY[tab]}</Text>
          ) : (
            rows.map((row, i) => (
              <View key={row.key} style={i > 0 && styles.divider}>
                {row}
              </View>
            ))
          )}
        </Card>

        <AskDrawer
          visible={asking}
          mentorFirstName={d.mentor.firstName}
          // design order: "A task", "Something else" (selected by default)
          contexts={
            openTasks.length ? [A_TASK, SOMETHING_ELSE] : [SOMETHING_ELSE]
          }
          defaultIndex={openTasks.length ? 1 : 0}
          tasks={openTasks}
          onClose={() => setAsking(false)}
          onSend={async (ctx, text) => {
            if (ctx.key === 'task' && ctx.threadId) {
              // a task has one thread: the question goes there
              const sent = await dispatch(
                sendReply({ threadId: ctx.threadId, text }),
              );
              if (sendReply.fulfilled.match(sent)) return ctx.threadId;
              toast.error(sent.payload ?? "Couldn't send. Try again.");
              return null;
            }
            const result = await dispatch(askQuestion(text));
            if (askQuestion.fulfilled.match(result)) {
              setTab('questions');
              return result.payload.id;
            }
            toast.error(result.payload ?? "Couldn't send. Try again.");
            return null;
          }}
          onView={threadId => navigation.navigate('MentorThread', { threadId })}
        />
      </>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      header={
        <HeaderBar
          variant="page"
          title="My mentor"
          onBack={navigation.goBack}
          testID="mentor.header"
        />
      }
      testID="mentor.screen"
    >
      <ScrollView
        key={m.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          m.data ? (
            <RefreshControl
              refreshing={m.refreshing}
              onRefresh={m.refresh}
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

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 48,
    gap: 14,
  },
  stack: { gap: 16 },
  divider: { borderTopWidth: 1, borderTopColor: P.line2 },
  empty: { padding: 24, textAlign: 'center' },
});
