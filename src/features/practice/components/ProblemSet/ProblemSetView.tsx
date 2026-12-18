import React from 'react';
import { CheckCircle2 } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import {
  BackLink,
  Card,
  ErrorState,
  PageHeading,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import type {
  Difficulty,
  ProblemSet,
  ProblemSetStatus,
  SetProblem,
} from '../../models/practice.types';
import { Tag, type TagTone } from '../Proto';

const STATUS_TONE: Record<ProblemSetStatus, TagTone> = {
  not_started: 'plain',
  in_progress: 'am',
  completed: 'gr',
  missed: 'rd',
};

const DIFF_TONE: Record<Difficulty, TagTone> = {
  Easy: 'gr',
  Medium: 'am',
  Hard: 'rd',
};

type Props = {
  /** "Daily quests" */
  backLabel: string;
  onBack: () => void;
  data: ProblemSet | null;
  loading: boolean;
  failed: boolean;
  error: string | null;
  onRetry: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenProblem: (p: SetProblem) => void;
  /** "Couldn't load this quest" */
  errorTitle: string;
  /** testID prefix: "quest" → quest.screen, quest.problem.3 … */
  testID: string;
};

/**
 * A set of problems on its own page (web: a quest or an assignment): back
 * link, title, window / due date, description card, then "x/y solved" with
 * the status pill and one row per problem (title link + difficulty pill).
 */
export function ProblemSetView({
  backLabel,
  onBack,
  data,
  loading,
  failed,
  error,
  onRetry,
  refreshing,
  onRefresh,
  onOpenProblem,
  errorTitle,
  testID: id,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  const problemRow = (s: ProblemSet, p: SetProblem, i: number) => {
    const body = (
      <>
        <View style={styles.rowTitle}>
          <Text
            variant="bodyStrong"
            color={s.open ? 'secondary' : 'textBody'}
            style={styles.flexShrink}
          >
            {p.title}
          </Text>
          {p.solved ? (
            <CheckCircle2
              size={16}
              color={colors.success}
              testID={`${id}.problem.${p.id}.solved`}
            />
          ) : null}
        </View>
        {p.optional ? <Tag label="Optional" /> : null}
        <Tag label={p.difficulty} tone={DIFF_TONE[p.difficulty]} />
      </>
    );
    const style = [styles.row, i > 0 && styles.divider];
    return s.open ? (
      <Touchable
        key={p.id}
        onPress={() => onOpenProblem(p)}
        accessibilityRole="link"
        accessibilityLabel={[
          p.title,
          p.difficulty,
          p.optional ? 'optional' : null,
          p.solved ? 'solved' : null,
        ]
          .filter(Boolean)
          .join(', ')}
        style={style}
        testID={`${id}.problem.${p.id}`}
      >
        {body}
      </Touchable>
    ) : (
      <View key={p.id} style={style} testID={`${id}.problem.${p.id}`}>
        {body}
      </View>
    );
  };

  const content = (s: ProblemSet) => (
    <>
      <PageHeading
        title={s.title}
        intro={s.subtitle}
        testID={`${id}.heading`}
      />
      {s.description ? (
        <Card testID={`${id}.description`}>
          <Text variant="bodyLarge" color="textBody">
            {s.description}
          </Text>
        </Card>
      ) : null}
      <Card testID={`${id}.problems`}>
        <View style={styles.head}>
          <Text variant="title" testID={`${id}.solved`}>
            {`${s.solved}/${s.total} solved`}
          </Text>
          <Tag
            label={s.statusLabel}
            tone={STATUS_TONE[s.status]}
            testID={`${id}.status`}
          />
        </View>
        {s.note ? (
          <Text color="textSecondary" style={styles.note} testID={`${id}.note`}>
            {s.note}
          </Text>
        ) : null}
        {s.problems.length ? (
          s.problems.map((p, i) => problemRow(s, p, i))
        ) : (
          <Text color="textSecondary" style={styles.note}>
            No problems here yet.
          </Text>
        )}
      </Card>
    </>
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      onRefresh={data ? onRefresh : undefined}
      refreshing={refreshing}
      testID={`${id}.screen`}
    >
      <View style={styles.gap}>
        <BackLink label={backLabel} onPress={onBack} testID={`${id}.back`} />
        {loading ? (
          <View style={styles.gap} testID={`${id}.loading`}>
            <Skeleton height={56} radius={10} />
            <Skeleton height={70} radius={10} />
            <Skeleton height={160} radius={10} />
          </View>
        ) : failed || !data ? (
          <ErrorState title={errorTitle} message={error} onRetry={onRetry} />
        ) : (
          content(data)
        )}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  gap: { gap: 14 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 10,
  },
  note: { paddingVertical: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  rowTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  flexShrink: { flexShrink: 1 },
}));
