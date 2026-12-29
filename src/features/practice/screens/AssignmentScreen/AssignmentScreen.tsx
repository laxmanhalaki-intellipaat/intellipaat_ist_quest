import React from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { practiceApi } from '../../api/practice.api';
import { ProblemSetView } from '../../components/ProblemSet';

type Route = RouteProp<
  Record<'Assignment', { assignmentId: string; backLabel?: string }>,
  'Assignment'
>;

/**
 * One assignment, a task from the mentor (web: the assignment page): title,
 * due date, instructions, "x/y solved" with its status, and its problems. A
 * problem opens in Code Lab with the assignment context.
 */
export function AssignmentScreen() {
  const navigation = useNavigation();
  const { assignmentId, backLabel = 'Practice' } = useRoute<Route>().params;
  const q = useAsyncData(
    () => practiceApi.getAssignment(assignmentId),
    [assignmentId],
  );
  // back from Code Lab: show the new solved count
  useRefreshOnReturn(q.refresh, assignmentId);

  return (
    <ProblemSetView
      backLabel={backLabel}
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Main', { screen: 'PracticeTab' })
      }
      data={q.data}
      loading={q.loading}
      failed={q.failed}
      error={q.error}
      onRetry={q.retry}
      refreshing={q.refreshing}
      onRefresh={q.refresh}
      onOpenProblem={p =>
        navigation.navigate('CodeLab', { problemId: p.id, assignmentId })
      }
      errorTitle="Couldn't load this task"
      testID="assignment"
    />
  );
}
