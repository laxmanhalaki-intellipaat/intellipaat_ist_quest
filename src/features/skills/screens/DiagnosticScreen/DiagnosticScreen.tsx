import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight, Clock, Target } from 'lucide-react-native';
import { View } from 'react-native';
import { useStartDiagnostic } from '@features/assessments';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  HeaderBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { skillsApi } from '../../api/skills.api';
import { Tag } from '../../components/proto/Tag';
import { SectionTitle } from '../../components/SectionTitle';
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
    navigation.navigate(
      'Main',
      {
        screen: 'LearnTab',
        params: { screen: 'Learn', params: { skillId } },
      },
      { pop: true },
    );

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
        retaking={starting}
        onRetake={start}
        onSkill={openSkill}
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
      header={
        <HeaderBar
          title={q.data?.state === 'done' ? 'Your result' : 'Find my level'}
          onBack={exit}
          variant="page"
          testID="diagnostic.header"
        />
      }
      testID="skills.diagnostic.screen"
    >
      <View>{body}</View>
    </Screen>
  );
}

type ResultProps = {
  d: Diagnostic;
  retaking: boolean;
  onRetake: () => void;
  onSkill: (skillId?: string) => void;
};

/** Submitted: score per skill, levels to improve and the suggested starting levels. */
function Result({ d, retaking, onRetake, onSkill }: ResultProps) {
  const styles = useStyles();
  const list = d.suggestions;
  const score = list.reduce((n, x) => n + x.score, 0);
  const max = list.reduce((n, x) => n + x.maxScore, 0);
  const areas = list.flatMap(x =>
    x.toImprove.map(level => `Level ${level} · ${x.skill}`),
  );
  const level = (x: Diagnostic['suggestions'][number]) =>
    `L${x.level}${x.levelLabel ? ` ${x.levelLabel}` : ''}`;
  return (
    <View testID="diagnostic.result">
      <Tag label="Suggestion only · never changes a verified level" tone="pu" />
      <Text
        variant="display"
        accessibilityRole="header"
        style={styles.resultTitle}
        testID="diagnostic.result.title"
      >
        {list.length ? 'Diagnostic result' : 'Check submitted'}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        testID="diagnostic.result.summary"
      >
        {!list.length
          ? 'Your suggested levels show here once your faculty releases them.'
          : `${
              max > 0
                ? `You scored ${score} of ${max}${
                    d.timeTaken ? ` in ${d.timeTaken}` : ''
                  }. `
                : ''
            }Use this to pick the right problems for you.`}
      </Text>
      {list.some(x => x.maxScore > 0) ? (
        <View style={styles.scores}>
          {list
            .filter(x => x.maxScore > 0)
            .map(x => {
              const pct = Math.round((x.score / x.maxScore) * 100);
              const color = pct >= 80 ? 'success' : 'primary';
              return (
                <Card
                  key={x.skill}
                  testID={`diagnostic.score.${x.skillId ?? x.skill}`}
                >
                  <Text variant="bodyStrong">{x.skill}</Text>
                  <View style={styles.tiles}>
                    {[
                      ['Score', `${x.score} / ${x.maxScore}`],
                      ['Accuracy', `${pct}%`],
                    ].map(([label, value]) => (
                      <View key={label} style={styles.tile}>
                        <Text variant="caption" color="textSecondary">
                          {label}
                        </Text>
                        <Text variant="headline" color={color}>
                          {value}
                        </Text>
                      </View>
                    ))}
                  </View>
                </Card>
              );
            })}
        </View>
      ) : null}
      {areas.length ? (
        <>
          <SectionTitle title="Areas to improve" />
          <View style={styles.areas} testID="diagnostic.areas">
            {areas.map(label => (
              <View key={label} style={styles.area}>
                <Text variant="label" color="textBody">
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
      {list.length ? (
        <>
          <SectionTitle title="Suggested starting levels" />
          <Card>
            {list.map((x, i) => (
              <Touchable
                key={x.skill}
                onPress={() => onSkill(x.skillId ?? undefined)}
                accessibilityRole="button"
                accessibilityLabel={`${x.skill}: start at ${level(x)}`}
                style={[styles.suggest, i > 0 && styles.divider]}
                testID={`diagnostic.suggest.${x.skillId ?? x.skill}`}
              >
                <View style={styles.flex}>
                  <Text variant="caption" color="textSecondary">
                    {x.skill}
                  </Text>
                  <Text variant="cardTitle">{level(x)}</Text>
                  {x.confidenceNote ? (
                    <Text variant="caption" color="textSecondary">
                      {x.confidenceNote}
                    </Text>
                  ) : null}
                </View>
                <Text variant="caption" color="textSecondary">
                  {x.goal ? `Your class goal is L${x.goal}` : 'No class goal'}
                </Text>
              </Touchable>
            ))}
          </Card>
        </>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="See my plan"
          trailingIcon={ArrowRight}
          onPress={() => onSkill()}
          testID="diagnostic.seePlan"
        />
        {d.canRetake ? (
          <Button
            label="Take it again"
            variant="outline"
            loading={retaking}
            onPress={onRetake}
            testID="diagnostic.retake"
          />
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 14, paddingBottom: t.space.xxl },
  gap: { gap: t.layout.cardGap },
  flex: { flex: 1 },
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
  resultTitle: { marginTop: t.space.md, marginBottom: 4 },
  scores: { gap: t.space.md, marginTop: 14 },
  tiles: { flexDirection: 'row', gap: t.space.sm, marginTop: 10 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  areas: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  area: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: t.radii.pill,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  suggest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: 11,
  },
  divider: {
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
  },
  actions: { gap: 10, marginTop: t.space.lg },
}));
