import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@ui';
import type { ProgramDetail } from '../../models/programs.types';
import { PField, S, T, Tag } from '../proto';
import { ErrorLine, SectionCard, errorText } from './common';

const APPLY_ERRORS = {
  qst_missing_answers: 'Answer every question.',
  qst_closed: 'Applications for this program have closed.',
};

/** My application: status, date and my answers under each question. */
export function ApplicationCard({
  application: a,
}: {
  application: NonNullable<ProgramDetail['application']>;
}) {
  return (
    <SectionCard
      title="My application"
      right={
        <Tag
          label={a.statusLabel}
          tone={a.tone}
          testID="program.application.status"
        />
      }
      testID="program.application"
    >
      {a.submitted ? <Text style={[T.xs, T.mut]}>{a.submitted}</Text> : null}
      {a.answers.map((x, i) => (
        <View key={x.question} style={[styles.qa, i > 0 && S.listDivider]}>
          <Text style={T.itemTitle}>{x.question}</Text>
          <Text style={[T.sm, T.ink2, styles.answer]}>{x.answer}</Text>
        </View>
      ))}
    </SectionCard>
  );
}

/** One multiline field per question; every answer is required. */
export function ApplyForm({
  questions,
  onSubmit,
}: {
  questions: string[];
  onSubmit: (answers: string[]) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<string[]>(() =>
    questions.map(() => ''),
  );
  const [missing, setMissing] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    const empty = questions.map((_q, i) => !answers[i]?.trim());
    setMissing(empty);
    if (empty.some(Boolean)) {
      setError(APPLY_ERRORS.qst_missing_answers);
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSubmit(answers);
    } catch (e) {
      setError(errorText(e, APPLY_ERRORS));
    } finally {
      setSending(false);
    }
  };

  return (
    <SectionCard title="Apply" testID="program.apply">
      {questions.length === 0 ? (
        <Text style={[T.sm, T.mut, styles.mb14]}>
          No questions for this program. Send your application when you're
          ready.
        </Text>
      ) : null}
      {questions.map((q, i) => (
        <View key={q}>
          <PField
            label={q}
            rows={3}
            value={answers[i]}
            onChangeText={text => {
              setAnswers(list => list.map((v, j) => (j === i ? text : v)));
              if (missing[i])
                setMissing(m => m.map((v, j) => (j === i ? false : v)));
            }}
            placeholder="Write your answer"
            testID={`program.apply.answer.${i}`}
          />
          {missing[i] ? (
            <ErrorLine
              text="Please answer this question."
              testID={`program.apply.answer.${i}.error`}
            />
          ) : null}
        </View>
      ))}
      <ErrorLine text={error} testID="program.apply.error" />
      <Button
        label="Send application"
        onPress={send}
        loading={sending}
        style={styles.start}
        testID="program.apply.send"
      />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  qa: { paddingVertical: 12, gap: 4 },
  answer: { marginTop: 2 },
  mb14: { marginBottom: 14 },
  start: { alignSelf: 'flex-start' },
});
