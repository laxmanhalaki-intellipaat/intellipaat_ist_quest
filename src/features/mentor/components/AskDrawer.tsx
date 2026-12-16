import React, { useState } from 'react';
import { ArrowLeft, Check, Send, X } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography } from '@theme';
import { Button, Text, Touchable, toast } from '@ui';
import type { AskContext } from '../models/mentor.types';
import { P, T } from './proto';

export const MIN_QUESTION_LENGTH = 10;

type Props = {
  visible: boolean;
  mentorFirstName: string;
  /** "About": the first is selected; more than one shows a picker */
  contexts: AskContext[];
  onClose: () => void;
  /** resolves with the thread the message went to, or null when it failed (the caller says why) */
  onSend: (ctx: AskContext, text: string) => Promise<string | null>;
  onView: (threadId: string) => void;
};

/** drawer('compose') → drawer('done'): full-height panel (min(400px, 100vw)). */
export function AskDrawer({
  visible,
  mentorFirstName,
  contexts,
  onClose,
  onSend,
  onView,
}: Props) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const ctx = contexts[index] ?? contexts[0];

  const close = () => {
    onClose();
    setSentTo(null);
    setText('');
    setIndex(0);
  };

  const send = async () => {
    const value = text.trim();
    if (sending) return;
    if (value.length < MIN_QUESTION_LENGTH) {
      toast.warning(`Add a little more detail so ${mentorFirstName} can help`);
      return;
    }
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
      animationType="slide"
      onRequestClose={close}
      presentationStyle="fullScreen"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.drw,
          { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 22 },
        ]}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
          {sentTo ? (
            <View testID="mentor.compose.sent">
              <View style={styles.dtop}>
                <View style={styles.flex} />
                <IconX
                  icon={X}
                  label="Close"
                  onPress={close}
                  testID="mentor.compose.close"
                />
              </View>
              <View style={styles.done}>
                <View style={styles.doneIcon}>
                  <Check size={26} color={P.gr} strokeWidth={2.4} />
                </View>
                <Text style={[T.h2, styles.doneTitle]}>
                  Sent to {mentorFirstName}
                </Text>
                <Text style={[T.sm, T.mut, styles.doneText]}>
                  We'll let you know when {mentorFirstName} replies.
                </Text>
                <Button
                  label="View"
                  variant="outline"
                  onPress={() => {
                    const id = sentTo;
                    close();
                    onView(id);
                  }}
                  testID="mentor.compose.view"
                />
              </View>
            </View>
          ) : (
            <View testID="mentor.compose">
              <View style={styles.dtop}>
                <IconX
                  icon={ArrowLeft}
                  label="Back"
                  onPress={close}
                  testID="mentor.compose.back"
                />
                <Text style={[T.h2, styles.flex]}>Ask {mentorFirstName}</Text>
                <IconX
                  icon={X}
                  label="Close"
                  onPress={close}
                  testID="mentor.compose.close"
                />
              </View>
              <View style={styles.dmeta}>
                <Text style={[T.mut, styles.about]}>About</Text>
                {contexts.length > 1 ? (
                  <View style={styles.options}>
                    {contexts.map((c, i) => (
                      <Touchable
                        key={c.key}
                        onPress={() => setIndex(i)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: i === index }}
                        testID={`mentor.compose.about.${c.key}`}
                      >
                        <Text style={[styles.metaText, i !== index && T.mut]}>
                          {c.title}
                        </Text>
                      </Touchable>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.metaText}>{ctx.title}</Text>
                )}
              </View>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                textAlignVertical="top"
                placeholder="What did you try, and where are you stuck?"
                placeholderTextColor={P.muted}
                accessibilityLabel="Your question"
                style={[T.sm, styles.dta]}
                testID="mentor.compose.text"
              />
              <Button
                label={`Send to ${mentorFirstName}`}
                icon={Send}
                loading={sending}
                onPress={send}
                style={styles.mt14}
                testID="mentor.compose.send"
              />
              <Text style={[T.xs, T.mut, styles.hint]}>
                {mentorFirstName} usually replies within 24 working hours.
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function IconX({
  icon: Icon,
  label,
  onPress,
  testID,
}: {
  icon: typeof X;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={label}
      style={styles.x}
      testID={testID}
    >
      <Icon size={18} color={P.ink} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  drw: { flex: 1, backgroundColor: P.card, paddingHorizontal: 22 },
  scroll: { flexGrow: 1 },
  flex: { flex: 1 },
  dtop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: P.line,
  },
  about: { width: 44, ...typography.bodyLarge },
  options: { flex: 1, gap: 6 },
  metaText: { ...typography.cardTitle, color: P.ink },
  dta: {
    marginTop: 14,
    minHeight: 6 * 21 + 20,
    borderRadius: 10,
    backgroundColor: P.soft,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  mt14: { marginTop: 14 },
  hint: { marginTop: 10, textAlign: 'center' },
  done: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 6 },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: P.gr2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: { marginTop: 14, marginBottom: 6 },
  doneText: { marginBottom: 20, textAlign: 'center' },
});
