import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft, Check, Send } from 'lucide-react-native';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { layout, radii, typography } from '@theme';
import {
  Button,
  EmptyState,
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

  let body;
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
      <View style={[S.card, styles.thread]}>
        <View style={styles.dhead}>
          <View style={S.flex}>
            <Text
              style={T.itemTitle}
              numberOfLines={1}
              accessibilityRole="header"
              testID="thread.title"
            >
              {t.title}
            </Text>
            <Text style={[T.xs, T.mut]}>
              {isTask ? `${t.subtitle} · ${t.due}` : t.subtitle || 'Question'} ·{' '}
              <Text
                style={[styles.dst, { color: P[status.color] }]}
                testID="thread.status"
              >
                {status.label}
              </Text>
            </Text>
          </View>
          {t.problemId ? (
            <Touchable
              onPress={() =>
                navigation.navigate('CodeLab', { problemId: t.problemId! })
              }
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
              testID="thread.openProgram"
            >
              <Text style={styles.link}>View in Programs</Text>
            </Touchable>
          ) : null}
        </View>

        <View style={styles.dmsgs} testID="thread.messages">
          {isTask && t.brief ? (
            <View style={styles.brief} testID="thread.brief">
              <Text style={[T.xs, T.mut, styles.mb4]}>Task from {first}</Text>
              <Text style={[T.sm, styles.briefText]}>{t.brief}</Text>
            </View>
          ) : null}
          {t.messages.map(msg => (
            <Message key={msg.id} msg={msg} mentorFirstName={first} />
          ))}
          {t.messages.length === 0 && isTask && t.status !== 'done' ? (
            <Text style={[T.xs, T.mut, styles.emptyHint]}>
              Questions about this task? Ask below. {first} sees the task with
              your message.
            </Text>
          ) : null}
        </View>

        {isClosed(t) ? (
          <View style={[styles.dfoot, styles.closed]} testID="thread.closed">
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
          <>
            <View style={styles.dreply}>
              <TextInput
                value={reply}
                onChangeText={setReply}
                multiline
                placeholder={
                  isTask ? 'Ask about this task or post an update' : 'Reply'
                }
                placeholderTextColor={P.muted}
                accessibilityLabel="Reply"
                style={[T.sm, styles.inp]}
                testID="thread.reply"
              />
              <Button
                label="Send"
                icon={Send}
                variant="primaryOutline"
                disabled={!reply.trim()}
                loading={busy === 'send'}
                onPress={send}
                testID="thread.send"
              />
            </View>
            {footer ? (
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
          </>
        )}
      </View>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <Button
          label="My mentor"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={navigation.goBack}
          accessibilityLabel="Back"
          testID="thread.back"
        />
      }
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
  mentorFirstName,
}: {
  msg: MentorMessage;
  mentorFirstName: string;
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
          {me ? 'You' : mentorFirstName} · {msg.time}
        </Text>
        <View style={[styles.bub, me ? styles.bubMe : styles.bubThem]}>
          <Text style={[T.sm, me && styles.white]}>{msg.text}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 48 },
  thread: { overflow: 'hidden' },
  dhead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: layout.cardPaddingY,
    paddingHorizontal: layout.cardPaddingX,
    borderBottomWidth: 1,
    borderBottomColor: P.line,
  },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dst: { ...typography.captionStrong },
  link: { ...typography.button, color: P.pu },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dmsgs: { paddingVertical: 22, paddingHorizontal: layout.cardPaddingX },
  brief: {
    backgroundColor: P.or2,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 22,
  },
  briefText: { ...typography.bodyLarge },
  mb4: { marginBottom: 4 },
  right: { textAlign: 'right' },
  emptyHint: { textAlign: 'center', marginTop: 18 },
  dsys: {
    ...typography.caption,
    marginTop: -6,
    marginBottom: 16,
    textAlign: 'right',
  },
  msg: { flexDirection: 'row', marginBottom: 16 },
  msgMe: { justifyContent: 'flex-end' },
  msgCol: { maxWidth: '85%', alignItems: 'flex-start' },
  msgColMe: { alignItems: 'flex-end' },
  bub: { paddingVertical: 12, paddingHorizontal: 14 },
  bubThem: {
    backgroundColor: P.soft,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 16,
  },
  bubMe: {
    backgroundColor: P.pu,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 16,
  },
  white: { color: '#FFFFFF' },
  dreply: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: layout.cardPaddingX,
    borderTopWidth: 1,
    borderTopColor: P.line,
  },
  inp: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: P.soft,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  // .dfoot (final override): centred, 6 apart
  dfoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: layout.cardPaddingX,
    paddingBottom: 12,
  },
  closed: { paddingTop: 12, borderTopWidth: 1, borderTopColor: P.line },
});
