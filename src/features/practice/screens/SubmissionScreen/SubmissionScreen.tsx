import React, { useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import { Button, Card, Text } from '@ui';
import { practiceApi } from '../../api/practice.api';
import { CodeBlock } from '../../components/CodeBlock';
import { DetailPage } from '../../components/DetailPage';
import { STATUS_TAG, Tag } from '../../components/Proto';
import type { SubmissionDetail } from '../../models/practice.types';

type Route = RouteProp<
  Record<'Submission', { submissionId: string }>,
  'Submission'
>;

/** One submission (web): verdict, tests, score, time, where, then the code. */
export function SubmissionScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const { submissionId } = useRoute<Route>().params;
  const q = useAsyncData(
    () => practiceApi.getSubmission(submissionId),
    [submissionId],
  );
  const [opening, setOpening] = useState(false);
  const open = async (problem: SubmissionDetail['problem']) => {
    setOpening(true);
    const params = await practiceApi.reopenable(problem);
    setOpening(false);
    if (navigation.isFocused()) navigation.navigate('CodeLab', params);
  };
  return (
    <DetailPage
      backLabel="My submissions"
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Main', {
              screen: 'PracticeTab',
              params: { tab: 'submissions' },
            })
      }
      query={q}
      heading={s => ({ title: `Submission #${s.id}`, subtitle: s.title })}
      errorTitle="Couldn't load this submission"
      testID="submission"
    >
      {s => (
        <>
          <Card testID="submission.facts">
            <View style={styles.fact}>
              <Text color="textSecondary" style={styles.label}>
                Verdict
              </Text>
              <Tag
                label={s.verdict}
                tone={STATUS_TAG[s.tone]}
                testID="submission.verdict"
              />
            </View>
            {s.facts.map(f => (
              <View key={f.label} style={[styles.fact, styles.divider]}>
                <Text color="textSecondary" style={styles.label}>
                  {f.label}
                </Text>
                <Text variant="bodyStrong" style={styles.value}>
                  {f.value}
                </Text>
              </View>
            ))}
          </Card>
          <Button
            label="Open problem"
            variant="primaryOutline"
            onPress={() => open(s.problem)}
            loading={opening}
            testID="submission.openProblem"
          />
          {s.compileOutput ? (
            <Card style={styles.block}>
              <Text variant="title">Compiler output</Text>
              <CodeBlock
                text={s.compileOutput}
                danger
                testID="submission.compileOutput"
              />
            </Card>
          ) : null}
          {s.code !== null ? (
            <Card style={styles.block}>
              <Text variant="title">Code</Text>
              <CodeBlock text={s.code} testID="submission.code" />
            </Card>
          ) : null}
        </>
      )}
    </DetailPage>
  );
}

const useStyles = makeStyles(t => ({
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  label: { width: 120 },
  value: { flex: 1 },
  block: { gap: 12 },
}));
