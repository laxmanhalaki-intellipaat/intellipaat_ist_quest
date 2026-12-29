import React, { type ReactNode } from 'react';
import { Check } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Chip,
  HeaderBar,
  ProgressBar,
  Screen,
  Text,
  Touchable,
} from '@ui';
import type { PaperQuestion } from '../../models/assessments.types';

export type SaveState = 'saved' | 'saving' | 'failed';

type Props = {
  question: PaperQuestion;
  index: number;
  total: number;
  /** option index */
  chosen: number | undefined;
  /** "19:42" */
  timeLeft: string;
  saveState: SaveState;
  onChoose: (option: number) => void;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  onExit: () => void;
  /** above the question: "Welcome back" */
  notice?: ReactNode;
  /** under the question text: can't be answered in the app */
  webOnly?: ReactNode;
  /** dialogs */
  children?: ReactNode;
};

const SAVE = {
  saved: { label: 'Saved', tone: 'success', icon: Check },
  saving: { label: 'Saving…', tone: 'neutral', icon: undefined },
  failed: { label: 'Not saved yet', tone: 'warning', icon: undefined },
} as const;

/**
 * "Find my level": one question at a time with Back / Next pinned at the
 * bottom. Shows the time left, since the server closes the check when it ends.
 */
export function LevelCheckQuestion({
  question: q,
  index,
  total,
  chosen,
  timeLeft,
  saveState,
  onChoose,
  onBack,
  onNext,
  onFinish,
  onExit,
  notice,
  webOnly,
  children,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const last = index === total - 1;
  const forward = last ? onFinish : onNext;
  const save = SAVE[saveState];
  return (
    <Screen
      edges={['top']}
      contentStyle={styles.content}
      testID="attempt.screen"
      header={
        <HeaderBar
          title="Find my level"
          onBack={onExit}
          variant="page"
          testID="attempt.header"
          right={
            <Chip
              label={save.label}
              tone={save.tone}
              icon={save.icon}
              style={styles.save}
              testID="attempt.saveState"
            />
          }
        />
      }
      footer={
        <View style={styles.footer}>
          <Button
            label="Back"
            variant="outline"
            disabled={index === 0}
            onPress={onBack}
            style={styles.flex}
            testID="attempt.prev"
          />
          <Button
            label={last ? 'Finish' : 'Next'}
            onPress={forward}
            style={styles.flex}
            testID={last ? 'attempt.finish' : 'attempt.next'}
          />
        </View>
      }
    >
      {notice}
      <View style={styles.progress}>
        <View style={styles.progressRow}>
          <Text
            variant="body"
            color="textSecondary"
            style={styles.flex}
            testID="attempt.position"
          >
            Question {index + 1} of {total}
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            accessibilityLabel={`Time left ${timeLeft}`}
            testID="attempt.timer"
          >
            {timeLeft} left
          </Text>
        </View>
        <ProgressBar
          value={(index + 1) / total}
          tone="secondary"
          width="100%"
          height={8}
          accessibilityLabel={`Question ${index + 1} of ${total}`}
        />
      </View>
      <Text variant="headline">{q.text}</Text>
      {q.code ? (
        <ScrollView
          horizontal
          style={styles.code}
          contentContainerStyle={styles.codeIn}
          testID="attempt.code"
        >
          <Text variant="codeSmall">{q.code}</Text>
        </ScrollView>
      ) : null}
      {webOnly}
      <View style={styles.options} accessibilityRole="radiogroup">
        {q.options.map((o, i) => {
          const on = chosen === i;
          return (
            <Touchable
              key={o}
              onPress={() => onChoose(i)}
              disabled={!q.answerable}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o}
              feedback="none"
              style={[styles.option, on && styles.optionOn]}
              testID={`attempt.option.${i}`}
            >
              <View style={[styles.dot, on && styles.dotOn]}>
                {on ? (
                  <Check size={13} color={colors.onSecondary} strokeWidth={3} />
                ) : null}
              </View>
              <Text variant="bodyLarge" style={styles.flex}>
                {o}
              </Text>
            </Touchable>
          );
        })}
      </View>
      {chosen == null ? (
        <Touchable
          onPress={forward}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.skip}
          testID="attempt.skip"
        >
          <Text variant="label" color="secondary">
            I don't know this yet, skip
          </Text>
        </Touchable>
      ) : null}
      {children}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 14, gap: 14 },
  flex: { flex: 1 },
  save: { alignSelf: 'center' },
  footer: { flexDirection: 'row', gap: 10 },
  progress: { gap: 8 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  code: {
    flexGrow: 0,
    borderRadius: 12,
    backgroundColor: t.colors.surfaceMuted,
  },
  codeIn: { paddingVertical: 12, paddingHorizontal: 12 },
  options: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  optionOn: {
    borderColor: t.colors.secondary,
    backgroundColor: t.colors.secondarySoft,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: t.colors.border,
  },
  dotOn: {
    borderColor: t.colors.secondary,
    backgroundColor: t.colors.secondary,
  },
  skip: { alignSelf: 'flex-start' },
}));
