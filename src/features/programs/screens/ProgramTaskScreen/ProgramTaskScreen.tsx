import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Send } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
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
import { BackButton, PageHead } from '../../components/PageHead';
import {
  P,
  PField,
  ProtoAvatar,
  S,
  T,
  Tag,
  Timeline,
} from '../../components/proto';
import type { TaskMessage } from '../../models/programs.types';

type Params = { taskId: string };

/** A program task (prototype V.thread): mentor thread + reply, task details, history. */
export function ProgramTaskScreen() {
  const navigation = useNavigation();
  const { taskId } = useRoute().params as Params;
  const q = useAsyncData(() => programsApi.getTask(taskId), [taskId]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const devScroll = useDevScroll();

  const send = async () => {
    const text = reply.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const next = await programsApi.replyTask(taskId, text);
      q.setData(() => next);
      setReply('');
      const mentor = next.messages.find(m => !m.mine)?.name.split(' ')[0];
      toast.success(
        `Reply sent. ${mentor ?? 'Your mentor'} gets a notification`,
      );
    } catch (e) {
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : "Couldn't send your reply. Try again.",
      );
    } finally {
      setSending(false);
    }
  };

  let body;
  if (q.loading) {
    body = (
      <View style={styles.stack} testID="task.loading">
        <Skeleton height={80} width="80%" />
        <Skeleton height={320} radius={radii.lg} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <View style={[S.card, S.pad]}>
        <ErrorState
          title="Couldn't load this task"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="task.error"
        />
      </View>
    );
  } else {
    const t = q.data;
    const messages: TaskMessage[] = t.messages;
    body = (
      <>
        <View testID="task.title">
          <PageHead
            title={t.title}
            intro={t.subtitle}
            right={
              <View>
                <Tag label={t.statusLabel} tone="pu" testID="task.status" />
              </View>
            }
          />
        </View>

        <View style={styles.stack}>
          <View style={[S.card, S.pad]} testID="task.thread">
            {messages.map(m => (
              <View
                key={m.id}
                style={[styles.msg, m.mine && styles.msgMe]}
                testID={`task.msg.${m.id}`}
              >
                <ProtoAvatar initials={m.initials} size={36} />
                <View style={[styles.msgBody, m.mine && styles.msgBodyMe]}>
                  <Text
                    style={[T.xs, T.mut, styles.meta, m.mine && styles.right]}
                  >
                    {m.name}
                    {m.role ? ` · ${m.role}` : ''} · {m.time}
                  </Text>
                  <View
                    style={[styles.bub, m.mine ? styles.bubMe : styles.bubThem]}
                  >
                    <Text style={T.sm}>{m.text}</Text>
                  </View>
                </View>
              </View>
            ))}
            <View style={styles.form}>
              <PField
                label="Reply on this task"
                rows={3}
                value={reply}
                onChangeText={setReply}
                placeholder="Write an update or ask a question"
                testID="task.reply"
              />
              <View style={styles.formRow}>
                <Text style={[T.xs, T.mut, S.flex]}>
                  Your mentor usually replies within 24 working hours.
                </Text>
                <Button
                  label="Send"
                  icon={Send}
                  variant="primaryOutline"
                  disabled={!reply.trim() || sending}
                  onPress={send}
                  testID="task.send"
                />
              </View>
            </View>
          </View>

          <View style={[S.card, S.pad]} testID="task.details">
            <Text style={T.h3}>Task details</Text>
            <View style={styles.mt8}>
              {t.details.map((d, i) => (
                <View
                  key={d.label}
                  style={[styles.detail, i > 0 && S.listDivider]}
                >
                  <Text style={[T.sm, T.mut, S.flex]}>{d.label}</Text>
                  <Text style={T.itemTitle}>{d.value}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[S.card, S.pad]}>
            <Text style={T.h3}>History</Text>
            <View style={styles.mt12}>
              <Timeline
                items={t.history.map(h => ({
                  title: h.label,
                  note: h.date,
                  state:
                    h.state === 'done'
                      ? 'ok'
                      : h.state === 'current'
                      ? 'now'
                      : 'todo',
                }))}
                testID="task.history"
              />
            </View>
          </View>
        </View>
      </>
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
          testID="task.back"
        />
      }
      testID="task.screen"
    >
      <ScrollView
        key={q.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {body}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 48 },
  stack: { gap: 18 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  msg: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  msgMe: { flexDirection: 'row-reverse' },
  msgBody: { flex: 1, alignItems: 'flex-start' },
  msgBodyMe: { alignItems: 'flex-end' },
  meta: { marginBottom: 4 },
  right: { textAlign: 'right' },
  bub: { paddingVertical: 12, paddingHorizontal: 14 },
  bubThem: {
    backgroundColor: P.soft,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 16,
  },
  bubMe: {
    backgroundColor: P.pu2,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 16,
  },
  form: { borderTopWidth: 1, borderTopColor: P.line, paddingTop: 16 },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -4,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
  },
});
