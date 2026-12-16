import React, { useState } from 'react';
import { Check, Send } from 'lucide-react-native';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '@hooks/useKeyboardHeight';
import { typography } from '@theme';
import { Button, Text, Touchable, toast } from '@ui';
import type { AskContext } from '../models/mentor.types';
import { P, T } from './proto';

export const MIN_QUESTION_LENGTH = 10;

/** An open task the question can be about (it goes to that task's thread). */
export type AskTask = { threadId: string; title: string };

type Props = {
  visible: boolean;
  mentorFirstName: string;
  /** "About" chips; the first is selected. A context with key 'task' lists `tasks` to pick from. */
  contexts: AskContext[];
  /** the chip selected when it opens (default: the first) */
  defaultIndex?: number;
  tasks?: AskTask[];
  onClose: () => void;
  /** resolves with the thread the message went to, or null when it failed (the caller says why) */
  onSend: (ctx: AskContext, text: string) => Promise<string | null>;
  onView: (threadId: string) => void;
};

/** "Ask Neha" bottom sheet: About chips, the question, Send; then "Sent". */
export function AskDrawer({
  visible,
  mentorFirstName,
  contexts,
  defaultIndex = 0,
  tasks = [],
  onClose,
  onSend,
  onView,
}: Props) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [index, setIndex] = useState(defaultIndex);
  const [taskIndex, setTaskIndex] = useState(0);
  const [text, setText] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const picked = contexts[index] ?? contexts[0];
  const isTask = picked?.key === 'task';
  const task = tasks[taskIndex] ?? tasks[0];

  const close = () => {
    onClose();
    setSentTo(null);
    setText('');
    setIndex(defaultIndex);
    setTaskIndex(0);
  };

  const send = async () => {
    const value = text.trim();
    if (sending || !picked) return;
    if (value.length < MIN_QUESTION_LENGTH) {
      toast.warning(`Add a little more detail so ${mentorFirstName} can help`);
      return;
    }
    const ctx: AskContext =
      isTask && task
        ? { ...picked, title: task.title, threadId: task.threadId }
        : picked;
    setSending(true);
    try {
      const threadId = await onSend(ctx, value);
      if (threadId) {
        setSentTo(threadId);
        setText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View
        style={[
          styles.root,
          { paddingTop: insets.top + 24, paddingBottom: keyboard },
        ]}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={close}
          accessibilityLabel="Close"
          testID="mentor.compose.backdrop"
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.body,
              { paddingBottom: insets.bottom + 20 },
            ]}
          >
            {sentTo ? (
              <View style={styles.done} testID="mentor.compose.sent">
                <View style={styles.doneIcon}>
                  <Check size={26} color={P.gr} strokeWidth={2.4} />
                </View>
                <Text style={[T.h2, styles.doneTitle]}>
                  Sent to {mentorFirstName}
                </Text>
                <Text style={[T.sm, T.mut, styles.center]}>
                  We'll let you know when {mentorFirstName} replies.
                </Text>
                <View style={styles.doneActions}>
                  <Button
                    label="Close"
                    variant="outline"
                    onPress={close}
                    style={styles.flex}
                    testID="mentor.compose.close"
                  />
                  <Button
                    label="View"
                    onPress={() => {
                      const id = sentTo;
                      close();
                      onView(id);
                    }}
                    style={styles.flex}
                    testID="mentor.compose.view"
                  />
                </View>
              </View>
            ) : (
              <View testID="mentor.compose">
                <Text style={T.h2} accessibilityRole="header">
                  Ask {mentorFirstName}
                </Text>
                <Text style={[T.sm, T.mut, styles.sub]}>
                  Your question goes with what you were working on.
                </Text>

                <Text style={styles.label}>About</Text>
                <View style={styles.chips} accessibilityRole="radiogroup">
                  {contexts.map((c, i) => (
                    <Chip
                      key={c.key}
                      label={c.title}
                      on={i === index}
                      onPress={() => setIndex(i)}
                      testID={`mentor.compose.about.${c.key}`}
                    />
                  ))}
                </View>
                {isTask && tasks.length > 1 ? (
                  <View style={styles.tasks} testID="mentor.compose.tasks">
                    {tasks.map((t, i) => (
                      <Chip
                        key={t.threadId}
                        label={t.title}
                        on={i === taskIndex}
                        small
                        onPress={() => setTaskIndex(i)}
                        testID={`mentor.compose.task.${t.threadId}`}
                      />
                    ))}
                  </View>
                ) : null}
                {isTask && tasks.length === 1 && task ? (
                  <Text style={[T.sm, T.mut, styles.taskOne]}>
                    {task.title}
                  </Text>
                ) : null}

                <Text style={styles.label}>Your question</Text>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  multiline
                  textAlignVertical="top"
                  placeholder="What did you try, and where are you stuck?"
                  placeholderTextColor={P.muted}
                  accessibilityLabel="Your question"
                  style={[T.sm, styles.input]}
                  testID="mentor.compose.text"
                />
                <Button
                  label={`Send to ${mentorFirstName}`}
                  icon={Send}
                  loading={sending}
                  onPress={send}
                  style={styles.send}
                  testID="mentor.compose.send"
                />
                <Text style={[T.sm, T.mut, styles.center, styles.hint]}>
                  {mentorFirstName} usually replies within 24 working hours.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Chip({
  label,
  on,
  small,
  onPress,
  testID,
}: {
  label: string;
  on: boolean;
  small?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={[styles.chip, small && styles.chipSmall, on && styles.chipOn]}
      testID={testID}
    >
      <Text
        numberOfLines={1}
        style={[styles.chipText, small && T.sm, { color: on ? P.or : P.ink }]}
      >
        {label}
      </Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(16, 24, 40, 0.5)' },
  sheet: {
    backgroundColor: P.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '100%',
    overflow: 'hidden',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: P.btnGhostBorder,
    marginTop: 10,
  },
  body: { paddingHorizontal: 20, paddingTop: 20 },
  flex: { flex: 1 },
  sub: { marginTop: 4 },
  label: { ...typography.bodyLarge, color: P.ink2, marginTop: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tasks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  taskOne: { marginTop: 8 },
  chip: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    justifyContent: 'center',
    maxWidth: '100%',
  },
  chipSmall: { height: 34, paddingHorizontal: 14 },
  chipOn: { borderColor: P.chipOnBorder, backgroundColor: P.or2 },
  chipText: { ...typography.cardTitle },
  input: {
    marginTop: 10,
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: P.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: P.ink,
  },
  send: { marginTop: 16 },
  hint: { marginTop: 12 },
  center: { textAlign: 'center' },
  done: { alignItems: 'center', paddingVertical: 24 },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: P.gr2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: { marginTop: 14, marginBottom: 6 },
  doneActions: {
    flexDirection: 'row',
    gap: 12,
    alignSelf: 'stretch',
    marginTop: 20,
  },
});
