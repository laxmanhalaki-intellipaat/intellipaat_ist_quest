import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Layers } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { makeStyles } from '@theme';
import { practiceApi } from '../../api/practice.api';
import { TopicCard } from '../../components/TopicCard';
import { useTabRefresh, type TabRefresh } from '../../hooks/useTabRefresh';
import { TabBody } from './TabBody';

/** "Topics" (web): one card per topic with its progress; opens its problem sets. */
export function TopicsTab({ tabRefresh }: { tabRefresh: TabRefresh }) {
  const styles = useStyles();
  const navigation = useNavigation();
  const q = useAsyncData(practiceApi.getTopics);
  useTabRefresh(tabRefresh, q.refresh);
  // back from solving: show the new counts
  useRefreshOnReturn(q.refresh, 'topics');
  return (
    <TabBody
      query={q}
      isEmpty={topics => topics.length === 0}
      empty={{
        icon: Layers,
        title: 'No topics for you yet',
        message:
          'When your faculty adds a topic, it shows here. Until then, pick any problem in All problems.',
      }}
      errorTitle="Couldn't load topics"
      testID="practice.topics"
    >
      {topics => (
        <View style={styles.list}>
          {topics.map(t => (
            <TopicCard
              key={t.id}
              card={t}
              cta="Open topic"
              onOpen={() => navigation.navigate('Topic', { topicId: t.id })}
              testID={`practice.topic.${t.id}`}
            />
          ))}
        </View>
      )}
    </TabBody>
  );
}

const useStyles = makeStyles(() => ({ list: { gap: 18 } }));
