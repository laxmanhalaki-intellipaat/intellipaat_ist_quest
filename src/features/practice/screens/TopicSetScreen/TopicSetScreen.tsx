import React, { useEffect } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { useAppDispatch } from '@store/hooks';
import { Card, Text } from '@ui';
import { practiceApi } from '../../api/practice.api';
import { DetailPage } from '../../components/DetailPage';
import { ProblemRow } from '../../components/ProblemRow';
import { useBookmarks } from '../../hooks/useBookmarks';
import { fetchPractice } from '../../store/practice.slice';

type Route = RouteProp<
  Record<'TopicSet', { topicId: string; setId: string }>,
  'TopicSet'
>;

/** One problem set of a topic (web): its problems, solved in any order. */
export function TopicSetScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { topicId, setId } = useRoute<Route>().params;
  const q = useAsyncData(
    () => practiceApi.getTopicSet(topicId, setId),
    [topicId, setId],
  );
  useRefreshOnReturn(q.refresh, setId);
  const { bookmarks, bookmark } = useBookmarks();
  // opened by a link: the saved problems may not be loaded yet
  useEffect(() => {
    dispatch(fetchPractice());
  }, [dispatch]);
  return (
    <DetailPage
      backLabel={q.data?.topicTitle ?? 'Topic'}
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Topic', { topicId })
      }
      query={q}
      heading={s => s}
      errorTitle="Couldn't load these problems"
      testID="topicSet"
    >
      {s => (
        <>
          {s.description ? <Text>{s.description}</Text> : null}
          <Card testID="topicSet.problems">
            {s.problems.length ? (
              s.problems.map((p, i) => (
                <ProblemRow
                  key={p.id}
                  problem={p}
                  saved={Boolean(bookmarks[p.id])}
                  onOpen={() =>
                    navigation.navigate('CodeLab', { problemId: p.id })
                  }
                  onToggleSave={() => bookmark(p.id)}
                  divider={i < s.problems.length - 1}
                />
              ))
            ) : (
              <Text color="textSecondary">No problems here yet.</Text>
            )}
          </Card>
        </>
      )}
    </DetailPage>
  );
}
