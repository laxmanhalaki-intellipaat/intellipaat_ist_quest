import React, { useState } from 'react';
import {
  Check,
  Circle,
  CircleCheck,
  Square,
  SquareCheck,
  X,
} from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  Skeleton,
  Text,
  Touchable,
  toast,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { plural } from '../../api/learnPath.mappers';
import type { LpQuestion, LpQuiz } from '../../models/learnPath.types';
import { LpTag } from '../LpTag';

type Props = {
  exerciseId: number;
  pathId?: number | null;
  /** after a submit: the XP earned */
  onSubmitted?: (quiz: LpQuiz) => void;
};

/** "You need 70% to pass. You have 2 tries left." */
function triesRule({ passPercent, triesLeft }: LpQuiz): string {
  if (!passPercent) return 'You can submit only once.';
  // the server decides; an open quiz always has at least this try
  const left =
    triesLeft == null
      ? 'You can try until you pass.'
      : `You have ${Math.max(1, triesLeft)} ${
          triesLeft > 1 ? 'tries' : 'try'
        } left.`;
  return `You need ${passPercent}% to pass. ${left}`;
}

/** The line under the score. */
function resultNote(quiz: LpQuiz): string {
  const answers = quiz.showAnswers
    ? 'Your answers are below, with the right ones marked.'
    : null;
  if (!quiz.passPercent)
    return answers ?? 'Quiz submitted. You can submit a quiz only once.';
  if (quiz.passed) return ['You passed.', answers].filter(Boolean).join(' ');
  if (quiz.canRetry) return `Not passed yet. ${triesRule(quiz)}`;
  return `You need ${quiz.passPercent}% to pass and have no tries left. Ask your teacher to reset the quiz.`;
}

type OptionState = 'right' | 'wrong' | 'picked' | 'plain';

/**
 * A quiz exercise (/lp/mcq/{id}): the answerable form, or after a submit the
 * score and, when the quiz allows it, the right answers. A quiz with a pass
 * mark can be tried again after a failed try while tries are left; one
 * without a pass mark is submitted once.
 */
export function QuizView({ exerciseId, pathId, onSubmitted }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const q = useAsyncData(
    () => learnPathApi.quiz(exerciseId, pathId),
    [exerciseId, pathId],
  );
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [sending, setSending] = useState(false);
  const [retrying, setRetrying] = useState(false);

  if (q.loading)
    return (
      <View style={styles.gap} testID="lpQuiz.loading">
        <Skeleton height={120} radius={16} />
        <Skeleton height={120} radius={16} />
      </View>
    );
  if (q.failed || !q.data)
    return (
      <Card>
        <ErrorState
          title="Couldn't load the quiz"
          message={q.error}
          onRetry={q.retry}
          testID="lpQuiz.error"
        />
      </Card>
    );

  const quiz = q.data;
  const done = !!quiz.result && !retrying;
  const left = quiz.questions.filter(x => !answers[x.id]?.length).length;

  const pick = (question: LpQuestion, index: number) => {
    if (done) return;
    setAnswers(a => {
      const cur = a[question.id] ?? [];
      const next = question.multiple
        ? cur.includes(index)
          ? cur.filter(i => i !== index)
          : [...cur, index].sort()
        : [index];
      return { ...a, [question.id]: next };
    });
  };

  const submit = async () => {
    if (left > 0 || sending) return;
    setSending(true);
    try {
      const body: Record<string, number[]> = {};
      quiz.questions.forEach(x => {
        body[String(x.id)] = answers[x.id] ?? [];
      });
      const result = await learnPathApi.submitQuiz(exerciseId, body, pathId);
      q.setData(() => result);
      setRetrying(false);
      onSubmitted?.(result);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const tryAgain = () => {
    setAnswers({});
    setRetrying(true);
  };

  const optionState = (question: LpQuestion, index: number): OptionState => {
    if (!done)
      return answers[question.id]?.includes(index) ? 'picked' : 'plain';
    const chosen = question.selected.includes(index);
    if (quiz.showAnswers) {
      if (question.correct.includes(index)) return 'right';
      if (chosen) return 'wrong';
      return 'plain';
    }
    return chosen ? 'picked' : 'plain';
  };

  return (
    <View style={styles.gap} testID="lpQuiz">
      {quiz.description ? (
        <Text variant="bodyLarge" color="textSecondary">
          {quiz.description}
        </Text>
      ) : null}
      {quiz.result && done ? (
        <Card
          style={[
            styles.result,
            (quiz.passPercent > 0 ? quiz.passed : quiz.result.percent >= 50)
              ? styles.resultGood
              : styles.resultLow,
          ]}
          testID="lpQuiz.result"
        >
          <Text variant="title">
            {`${quiz.result.correct} of ${quiz.result.total} · ${quiz.result.percent}%`}
            {quiz.result.xp > 0 ? ` · +${quiz.result.xp} XP` : ''}
          </Text>
          <Text variant="body" color="textSecondary">
            {resultNote(quiz)}
          </Text>
          {quiz.canRetry ? (
            <Button
              label="Try again"
              onPress={tryAgain}
              style={styles.retry}
              testID="lpQuiz.retry"
            />
          ) : null}
        </Card>
      ) : (
        <Text variant="caption" color="textSecondary">
          {`${plural(quiz.questions.length, 'question')}. ${triesRule(quiz)}`}
        </Text>
      )}
      {quiz.questions.map((question, qi) => (
        <Card key={question.id} testID={`lpQuiz.q.${question.id}`}>
          <Text variant="subtitle">{`${qi + 1}. ${question.text}`}</Text>
          {question.multiple ? (
            <Text variant="caption" color="textSecondary" style={styles.hint}>
              Choose all that apply
            </Text>
          ) : null}
          <View style={styles.options}>
            {question.options.map((label, oi) => {
              const st = optionState(question, oi);
              const on = st !== 'plain';
              const Icon =
                st === 'right'
                  ? Check
                  : st === 'wrong'
                  ? X
                  : question.multiple
                  ? on
                    ? SquareCheck
                    : Square
                  : on
                  ? CircleCheck
                  : Circle;
              const tint =
                st === 'right'
                  ? colors.success
                  : st === 'wrong'
                  ? colors.danger
                  : on
                  ? colors.primary
                  : colors.textMuted;
              return (
                <Touchable
                  key={oi}
                  onPress={() => pick(question, oi)}
                  disabled={done}
                  accessibilityRole={question.multiple ? 'checkbox' : 'radio'}
                  accessibilityState={{
                    checked: done ? question.selected.includes(oi) : on,
                    disabled: done,
                  }}
                  accessibilityLabel={`${label}${
                    st === 'right'
                      ? ', correct answer'
                      : st === 'wrong'
                      ? ', your answer, wrong'
                      : ''
                  }`}
                  style={[
                    styles.option,
                    st === 'picked' && styles.optPicked,
                    st === 'right' && styles.optRight,
                    st === 'wrong' && styles.optWrong,
                  ]}
                  testID={`lpQuiz.q.${question.id}.o.${oi}`}
                >
                  <Icon size={18} color={tint} strokeWidth={2.2} />
                  <Text variant="body" style={styles.flex}>
                    {label}
                  </Text>
                </Touchable>
              );
            })}
          </View>
          {done && quiz.showAnswers && question.isCorrect !== null ? (
            <LpTag
              label={question.isCorrect ? 'Correct' : 'Wrong'}
              tone={question.isCorrect ? 'gr' : 'rd'}
              style={styles.verdict}
              testID={`lpQuiz.q.${question.id}.verdict`}
            />
          ) : null}
        </Card>
      ))}
      {!done ? (
        <View style={styles.gapSm}>
          <Button
            label="Submit answers"
            onPress={submit}
            loading={sending}
            disabled={left > 0}
            testID="lpQuiz.submit"
          />
          {left > 0 ? (
            <Text variant="caption" color="textSecondary" align="center">
              {`Answer ${plural(left, 'more question')} to submit.`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  gap: { gap: t.space.md },
  gapSm: { gap: t.space.sm },
  flex: { flex: 1 },
  hint: { marginTop: t.space.xxs },
  options: { gap: t.space.sm, marginTop: t.space.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: t.space.md,
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  optPicked: {
    borderColor: t.colors.primaryBorder,
    backgroundColor: t.colors.primarySoft,
  },
  optRight: {
    borderColor: t.colors.successBorder,
    backgroundColor: t.colors.successSoft,
  },
  optWrong: {
    borderColor: t.colors.dangerBorder,
    backgroundColor: t.colors.dangerSoft,
  },
  verdict: { marginTop: t.space.md },
  result: { gap: t.space.xs, borderLeftWidth: 3 },
  retry: { marginTop: t.space.sm },
  resultGood: { borderLeftColor: t.colors.success },
  resultLow: { borderLeftColor: t.colors.warning },
}));
