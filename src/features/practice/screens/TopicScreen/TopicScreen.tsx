import React from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { Text } from '@ui';
import { practiceApi } from '../../api/practice.api';
import { DetailPage } from '../../components/DetailPage';
import { TopicCard } from '../../components/TopicCard';

type Route = RouteProp<Record<'Topic', { topicId: string }>, 'Topic'>;

/** One topic (web: Topics → a topic): its problem sets with their progress. */
export function TopicScreen() {
  const navigation = useNavigation();
  const { topicId } = useRoute<Route>().params;
  const q = useAsyncData(() => practiceApi.getTopic(topicId), [topicId]);
  useRefreshOnReturn(q.refresh, topicId);
  return (
    <DetailPage
      backLabel="Topics"
      onBack={() =>
        navigation.canGoBack()
          ? navigation.goBack()
          : navigation.navigate('Main', {
              screen: 'PracticeTab',
              params: { tab: 'topics' },
            })
      }
      query={q}
      heading={t => t}
      errorTitle="Couldn't load this topic"
      testID="topic"
    >
      {t => (
        <>
          {t.description ? <Text>{t.description}</Text> : null}
          {t.sets.length ? (
            t.sets.map(s => (
              <TopicCard
                key={s.id}
                card={s}
                cta="See problems"
                onOpen={() =>
                  navigation.navigate('TopicSet', { topicId, setId: s.id })
                }
                testID={`topic.set.${s.id}`}
              />
            ))
          ) : (
            <Text color="textSecondary">No problem sets here yet.</Text>
          )}
        </>
      )}
    </DetailPage>
  );
}
