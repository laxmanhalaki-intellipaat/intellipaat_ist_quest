import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Check, Send } from 'lucide-react-native';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { radii, typography } from '@theme';
import {
  Chip,
  EmptyState,
  HeaderBar,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  toast,
  Touchable,
  useDevScroll,
} from '@ui';
import { P, S, T } from '../../components/proto';
import { useMentor } from '../../hooks/useMentor';
import type { MentorMessage } from '../../models/mentor.types';
import {
  fetchThread,
  markThreadRead,
  selectMentorThread,
  sendReply,
  setSolved,
  submitTask,
} from '../../store/mentor.slice';
import {
  THREAD_STATUS,
  isClosed,
  threadFooter,
} from '../../utils/threadStatus';

type Params = { threadId: string };

const PILL_TONE = {
  or: 'primary',
  pu: 'secondary',
  rd: 'danger',
  gr: 'success',
  am: 'warning',
} as const;

/** dthread(): one task or question with the mentor — phone layout. */
export function MentorThreadScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { threadId } = useRoute().params as Params;
  const m = useMentor();
  const thread = useAppSelector(selectMentorThread(threadId));
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<'send' | 'status' | 'submit' | null>(null);
  const devScroll = useDevScroll();

  // The overview has only the last message: load the whole conversation.
  const known = !!thread;
  useEffect(() => {
    if (known) dispatch(fetchThread({ threadId }));
  }, [dispatch, threadId, known]);

  const unread = !!thread?.unread;
  const questionId = thread?.questionId ?? null;
  useEffect(() => {
    if (unread && questionId != null) dispatch(markThreadRead(threadId));
  }, [dispatch, threadId, unread, questionId]);

  /** Runs a write; on failure says why (the server's message). */
  const write = async (
    kind: 'send' | 'status' | 'submit',
    action: () => Promise<{ type: string; payload?: unknown }>,
  ): Promise<boolean> => {
    if (busy) return false;
    setBusy(kind);
    try {
      const result = await action();
      if (result.type.endsWith('/rejected')) {
        toast.error(
          typeof result.payload === 'string'
            ? result.payload
            : "Couldn't send. Try again.",
        );
        return false;
      }
      return true;
    } finally {
      setBusy(null);
    }
  };

  const first = m.data?.mentor.firstName ?? 'your mentor';

  const mentorName = m.data?.mentor.name ?? first;

  let body;
  let headerRight: React.ReactNode = null;
  let composer: React.ReactNode = null;
  if (m.loading) {
    body = <Skeleton height={480} radius={radii.lg} testID="thread.loading" />;
  } else if (m.failed) {
    body = (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load this conversation"
          message={m.error ?? 'Check your connection and try again.'}
          onRetry={m.retry}
          testID="thread.error"
        />
      </View>
    );
  } else if (!thread) {
    body = (
      <View style={[S.card, S.pad]}>
        <EmptyState
          title="Not found"
          message="This conversation is no longer available."
          testID="thread.missing"
        />
      </View>
    );
  } else {
    const t = thread;
    const status = THREAD_STATUS[t.status];
    const footer = threadFooter(t, first);
    const isTask = t.type === 'task';
    const send = async () => {
      const text = reply.trim();
      if (!text) return;
      if (
        await write('send', () => dispatch(sendReply({ threadId: t.id, text })))
      ) {
        setReply('');
        toast.success(`Sent to ${first}`);
      }
    };
    const solve = async (solved: boolean) => {
      if (
        (await write('status', () =>
          dispatch(setSolved({ threadId: t.id, solved })),
        )) &&
        solved
      )
        toast.success('Marked as solved');
    };
    const submitForReview = async () => {
      const text = reply.trim();
      if (!text) {
        toast.warning(
          'Write what you did in the box above (paste a link if you have one), then tap Submit for review',
        );
        return;
      }
      if (
        await write('submit', () =>
          dispatch(submitTask({ threadId: t.id, text })),
        )
      ) {
        setReply('');
        toast.success(`Submitted. ${first} will review it`);
      }
    };

    body = (
      <View testID="thread.body">
        <Text
          style={[T.h2, styles.title]}
          accessibilityRole="header"
          testID="thread.title"
        >
          {t.title}
        </Text>
        <Text style={[T.sm, T.mut]}>
          {isTask
            ? [t.subtitle, t.due ? t.due.replace(/^Due/, 'due') : null]
                .filter(Boolean)
                .join(' · ')
            : t.subtitle || 'Question'}
        </Text>
        {t.problemId ? (
          <Touchable
            onPress={() =>
              navigation.navigate('CodeLab', { problemId: t.problemId! })
            }
            style={styles.headLink}
            testID="thread.openProblem"
          >
            <Text style={styles.link}>Open problem</Text>
          </Touchable>
        ) : t.programTaskId ? (
          <Touchable
            onPress={() =>
              navigation.navigate('Main', {
                screen: 'CompeteTab',
                params: { screen: 'Programs' },
              })
            }
            style={styles.headLink}
            testID="thread.openProgram"
          >
            <Text style={styles.link}>View in Programs</Text>
          </Touchable>
        ) : null}

        <View style={styles.dmsgs} testID="thread.messages">
          {isTask && t.brief ? (
            <View style={styles.brief} testID="thread.brief">
              <Text style={[T.xs, T.mut, styles.mb4]}>Task from {first}</Text>
              <Text style={[T.sm, styles.briefText]}>{t.brief}</Text>
            </View>
          ) : null}
          {t.messages.map(msg => (
            <Message key={msg.id} msg={msg} mentorName={mentorName} />
          ))}
          {t.messages.length === 0 && isTask && t.status !== 'done' ? (
            <Text style={[T.xs, T.mut, styles.emptyHint]}>
              Questions about this task? Ask below. {first} sees the task with
              your message.
            </Text>
          ) : null}
        </View>

        {!isClosed(t) && footer ? (
          <View style={styles.dfoot}>
            {footer.kind === 'note' ? (
              <Text style={[T.xs, T.mut]} testID="thread.note">
                {footer.text}
              </Text>
            ) : footer.kind === 'markSolved' ? (
              <>
                <Text style={[T.xs, T.mut]}>Got your answer?</Text>
                <Touchable
                  onPress={() => solve(true)}
                  disabled={busy != null}
                  style={styles.linkRow}
                  testID="thread.solved"
                >
                  <Check size={14} color={P.pu} />
                  <Text style={styles.link}>Mark as solved</Text>
                </Touchable>
              </>
            ) : (
              <>
                <Text style={[T.xs, T.mut]}>Finished?</Text>
                <Touchable
                  onPress={submitForReview}
                  disabled={busy != null}
                  style={styles.linkRow}
                  testID="thread.submit"
                >
                  <Send size={14} color={P.pu} />
                  <Text style={styles.link}>Submit for review</Text>
                </Touchable>
              </>
            )}
          </View>
        ) : null}
      </View>
    );
    headerRight = (
      <Chip
        label={status.label}
        tone={PILL_TONE[status.color]}
        testID="thread.status"
      />
    );
    composer = isClosed(t) ? (
      <View style={styles.closed} testID="thread.closed">
        <Text style={[T.xs, T.mut]}>
          {t.status === 'done' ? 'Task approved' : 'Marked as solved'}
        </Text>
        {t.status === 'solved' ? (
          <Touchable
            onPress={() => solve(false)}
            disabled={busy != null}
            testID="thread.reopen"
          >
            <Text style={styles.link}>Reopen</Text>
          </Touchable>
        ) : null}
      </View>
    ) : (
      <View style={styles.dreply}>
        <TextInput
          value={reply}
          onChangeText={setReply}
          multiline
          placeholder={
            isTask ? 'Write an update or ask a question' : 'Write a reply'
          }
          placeholderTextColor={P.muted}
          accessibilityLabel="Reply"
          style={[T.sm, styles.inp]}
          testID="thread.reply"
        />
        <Touchable
          onPress={send}
          disabled={!reply.trim() || busy != null}
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{
            disabled: !reply.trim() || busy != null,
            busy: busy === 'send',
          }}
          style={[styles.sendBtn, !reply.trim() && styles.sendOff]}
          testID="thread.send"
        >
          {busy === 'send' ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Send size={22} color="#FFFFFF" />
          )}
        </Touchable>
      </View>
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
          title={thread?.type === 'question' ? 'Question' : 'Task'}
          onBack={navigation.goBack}
          right={headerRight}
          testID="thread.header"
        />
      }
      footer={composer}
      testID="thread.screen"
    >
      <ScrollView
        key={m.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {body}
      </ScrollView>
    </Screen>
  );
}

function Message({
  msg,
  mentorName,
}: {
  msg: MentorMessage;
  mentorName: string;
}) {
  if (msg.from === 'system') {
    return (
      <Text style={[T.mut, styles.dsys]} testID={`thread.msg.${msg.id}`}>
        {msg.text}
      </Text>
    );
  }
  const me = msg.from === 'me';
  return (
    <View
      style={[styles.msg, me && styles.msgMe]}
      testID={`thread.msg.${msg.id}`}
    >
      <View style={[styles.msgCol, me && styles.msgColMe]}>
        <Text style={[T.xs, T.mut, styles.mb4, me && styles.right]}>
          {me ? 'You' : mentorName} · {msg.time}
        </Text>
        <View style={[styles.bub, me ? styles.bubMe : styles.bubThem]}>
          <Text style={styles.bubText}>{msg.text}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
  title: { marginBottom: 4 },
  headLink: { alignSelf: 'flex-start', marginTop: 8 },
  link: { ...typography.button, color: P.pu },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dmsgs: { paddingTop: 20 },
  brief: {
    backgroundColor: P.or2,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  briefText: { ...typography.bodyLarge },
  mb4: { marginBottom: 6 },
  right: { textAlign: 'right' },
  emptyHint: { textAlign: 'center', marginTop: 18 },
  dsys: {
    ...typography.caption,
    marginTop: -6,
    marginBottom: 16,
    textAlign: 'right',
  },
  msg: { flexDirection: 'row', marginBottom: 18 },
  msgMe: { justifyContent: 'flex-end' },
  msgCol: { maxWidth: '85%', alignItems: 'flex-start' },
  msgColMe: { alignItems: 'flex-end' },
  bub: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12 },
  bubThem: { backgroundColor: P.soft },
  bubMe: { backgroundColor: P.pu2, borderRadius: 16 },
  bubText: { ...typography.bodyLarge, color: P.ink },
  dreply: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inp: {
    flex: 1,
    minHeight: 52,
    maxHeight: 120,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 15,
    color: P.ink,
  },
  sendBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: P.or,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOff: { opacity: 0.6 },
  dfoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  closed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
