import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, ArrowRight, Clock, Target } from 'lucide-react-native';
import { View } from 'react-native';
import { useStartDiagnostic } from '@features/assessments';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { skillsApi } from '../../api/skills.api';
import { Tag } from '../../components/proto/Tag';
import type { Diagnostic } from '../../models/skills.types';

/**
 * "Find my level" (GET /quest/diagnostic): the faculty's diagnostic quiz.
 * Start / Resume opens it in the timed attempt screen (POST /quest/diagnostic);
 * after submitting, the suggested starting level per skill shows here. It is a
 * suggestion only and never changes a verified level.
 */
export function DiagnosticScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const q = useAsyncData(skillsApi.getDiagnostic);
  const { start, starting } = useStartDiagnostic();

  // Back from the attempt screen: show the new state (running → done).
  const { refresh } = q;
  useEffect(
    () => navigation.addListener('focus', () => refresh()),
    [navigation, refresh],
  );

  const exit = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Main', {
          screen: 'LearnTab',
          params: { screen: 'Learn' },
        });
  const openSkill = (skillId?: string) =>
    navigation.navigate('Main', {
      screen: 'LearnTab',
      params: { screen: 'Learn', params: { skillId } },
    });

  let body;
  if (q.loading && !q.data) {
    body = (
      <View style={styles.gap} testID="diagnostic.loading">
        <Skeleton height={20} width="50%" />
        <Skeleton height={320} radius={16} />
      </View>
    );
  } else if (q.failed || !q.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load the level check"
          message={q.error}
          onRetry={q.retry}
          testID="diagnostic.error"
        />
      </Card>
    );
  } else if (q.data.state === 'done') {
    body = (
      <Result
        d={q.data}
        onSkill={openSkill}
        onToday={() => navigation.navigate('Main', { screen: 'TodayTab' })}
      />
    );
  } else {
    const d = q.data;
    const canStart = d.state === 'open' || d.state === 'running';
    const meta = [
      d.questions ? `${d.questions} questions` : null,
      d.durationMinutes ? `${d.durationMinutes} min` : null,
      `${d.maxAttempts} attempt${d.maxAttempts === 1 ? '' : 's'}`,
    ]
      .filter(Boolean)
      .join(' · ');
    body = (
      <Card testID="diagnostic.intro">
        <Tag label="Suggestion only" tone="pu" />
        <Text
          variant="display"
          accessibilityRole="header"
          style={styles.title}
          testID="diagnostic.title"
        >
          {d.title}
        </Text>
        {d.state === 'none' ? (
          <Text
            variant="bodyLarge"
            color="textSecondary"
            testID="diagnostic.none"
          >
            No level check is open for you right now. Your faculty opens one
            when it's time, and it shows here and in Assessments.
          </Text>
        ) : (
          <>
            <View style={styles.metaRow}>
              <Clock size={16} color={colors.textSecondary} />
              <Text
                variant="body"
                color="textSecondary"
                testID="diagnostic.meta"
              >
                {meta}
              </Text>
            </View>
            {d.windowLabel ? (
              <Text
                variant="caption"
                color="textSecondary"
                testID="diagnostic.window"
              >
                {d.windowLabel}
              </Text>
            ) : null}
            <View style={styles.paras}>
              {d.instructions.map(line => (
                <Text key={line} variant="body">
                  {line}
                </Text>
              ))}
            </View>
            {d.skills.length ? (
              <View style={styles.skills} testID="diagnostic.skills">
                <Target size={16} color={colors.secondary} />
                <Text variant="bodyStrong">
                  Checks {d.skills.join(' and ')}
                </Text>
              </View>
            ) : null}
            {!canStart ? (
              <Text
                variant="body"
                color="textSecondary"
                style={styles.blocked}
                testID="diagnostic.blocked"
              >
                {d.state === 'notOpen'
                  ? `This check ${d.windowLabel.toLowerCase()}.`
                  : d.state === 'closed'
                  ? 'This check has closed.'
                  : d.blockedMessage ?? "You can't take this check right now."}
              </Text>
            ) : null}
          </>
        )}
        <View style={styles.actions}>
          {canStart ? (
            <Button
              label={
                d.state === 'running' ? 'Resume the check' : 'Start the check'
              }
              trailingIcon={ArrowRight}
              loading={starting}
              onPress={start}
              testID="diagnostic.start"
            />
          ) : null}
          <Button
            label="Back"
            variant="outline"
            onPress={exit}
            testID="diagnostic.back"
          />
        </View>
      </Card>
    );
  }

  return (
    <Screen
      edges={['top']}
      contentStyle={styles.content}
      onRefresh={q.refresh}
      refreshing={q.refreshing}
      topBar={
        <Touchable
          onPress={exit}
          accessibilityRole="link"
          style={styles.exit}
          testID="diagnostic.exit"
        >
          <ArrowLeft size={16} color={colors.textLink} />
          <Text variant="bodyStrong" color="textLink">
            Back
          </Text>
        </Touchable>
      }
      testID="skills.diagnostic.screen"
    >
      <View>{body}</View>
    </Screen>
  );
}

type ResultProps = {
  d: Diagnostic;
  onSkill: (skillId?: string) => void;
  onToday: () => void;
};

/** Submitted: the suggested starting level per skill. */
function Result({ d, onSkill, onToday }: ResultProps) {
  const styles = useStyles();
  const level = (x: Diagnostic['suggestions'][number]) =>
    `L${x.level}${x.levelLabel ? ` ${x.levelLabel}` : ''}`;
  return (
    <Card testID="diagnostic.result">
      <Tag label="Suggestion only" tone="pu" />
      <Text
        variant="display"
        accessibilityRole="header"
        style={styles.title}
        testID="diagnostic.result.title"
      >
        {d.suggestions.length
          ? `Start ${d.suggestions
              .map(x => `${x.skill} at L${x.level}`)
              .join(' and ')}`
          : 'Check submitted'}
      </Text>
      <Text variant="bodyLarge" color="textSecondary">
        {d.suggestions.length
          ? 'This helps you pick the right problems. Your verified levels stay the same until you complete each level in Learn.'
          : 'Your suggested levels show here once your faculty releases them.'}
      </Text>
      {d.suggestions.length ? (
        <View style={styles.suggestList}>
          {d.suggestions.map(x => (
            <Touchable
              key={`${x.skill}-${x.level}`}
              onPress={() => onSkill(x.skillId ?? undefined)}
              accessibilityRole="button"
              accessibilityLabel={`${x.skill}: start at ${level(x)}`}
              style={styles.suggest}
              testID={`diagnostic.suggest.${x.skillId ?? x.skill}`}
            >
              <Text variant="bodyStrong">{x.skill}</Text>
              <Text variant="body" color="textSecondary">
                Start at {level(x)}
              </Text>
              {x.detail ? (
                <Text
                  variant="caption"
                  color="textSecondary"
                  testID={`diagnostic.suggest.${x.skillId ?? x.skill}.detail`}
                >
                  {`Score by level: ${x.detail}`}
                </Text>
              ) : null}
              {x.confidenceNote ? (
                <Text variant="caption" color="textSecondary">
                  {x.confidenceNote}
                </Text>
              ) : null}
            </Touchable>
          ))}
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="See my plan"
          trailingIcon={ArrowRight}
          onPress={() => onSkill()}
          testID="diagnostic.seePlan"
        />
        <Button
          label="Back to Today"
          variant="outline"
          onPress={onToday}
          testID="diagnostic.today"
        />
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: t.space.xs, paddingBottom: t.space.xxl },
  gap: { gap: t.layout.cardGap },
  exit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.xs,
    alignSelf: 'flex-start',
  },
  title: { marginTop: 14, marginBottom: t.space.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paras: { gap: t.space.sm, marginTop: t.space.md },
  skills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: t.space.md,
  },
  blocked: { marginTop: t.space.md },
  suggestList: { gap: 18, marginVertical: 18 },
  // the prototype's inner `.card.pad` with no shadow
  suggest: {
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.surfaceMuted,
    gap: 4,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: t.space.lg,
  },
}));
