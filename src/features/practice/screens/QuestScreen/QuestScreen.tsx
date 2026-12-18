import React from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useAsyncData } from '@hooks/useAsyncData';
import { practiceApi } from '../../api/practice.api';
import { ProblemSetView } from '../../components/ProblemSet';
import { useRefreshOnReturn } from '../../hooks/useRefreshOnReturn';

type Route = RouteProp<Record<'Quest', { questId: string }>, 'Quest'>;

/**
 * One Mini Quest (web: Daily quests → a quest): title, open window,
 * description, "x/y solved" with its status, and its problems. A problem
 * opens in Code Lab in quest mode.
 */
export function QuestScreen() {
  const navigation = useNavigation();
  const { questId } = useRoute<Route>().params;
  const q = useAsyncData(() => practiceApi.getQuest(questId), [questId]);
  // back from Code Lab: show the new solved count
  useRefreshOnReturn(q.refresh, questId);

  return (
    <ProblemSetView
      backLabel="Daily quests"
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Main', {
              screen: 'PracticeTab',
              params: { tab: 'quests' },
            })
      }
      data={q.data}
      loading={q.loading}
      failed={q.failed}
      error={q.error}
      onRetry={q.retry}
      refreshing={q.refreshing}
      onRefresh={q.refresh}
      onOpenProblem={p =>
        navigation.navigate('CodeLab', {
          problemId: p.id,
          mode: 'quest',
          questId,
        })
      }
      errorTitle="Couldn't load this quest"
      testID="quest"
    />
  );
}
