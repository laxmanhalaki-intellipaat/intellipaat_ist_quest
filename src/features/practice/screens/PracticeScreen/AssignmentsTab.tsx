import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ClipboardList } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { makeStyles } from '@theme';
import { Button, Card, Text } from '@ui';
import { practiceApi } from '../../api/practice.api';
import { STATUS_TAG, Tag } from '../../components/Proto';
import { useTabRefresh, type TabRefresh } from '../../hooks/useTabRefresh';
import { TabBody } from './TabBody';

/** "Assignments" (web): tasks from the faculty, finished ones last. */
export function AssignmentsTab({ tabRefresh }: { tabRefresh: TabRefresh }) {
  const styles = useStyles();
  const navigation = useNavigation();
  const q = useAsyncData(practiceApi.getAssignments);
  useTabRefresh(tabRefresh, q.refresh);
  useRefreshOnReturn(q.refresh, 'assignments');
  return (
    <TabBody
      query={q}
      isEmpty={items => items.length === 0}
      empty={{
        icon: ClipboardList,
        title: 'No assignments for you yet',
        message: 'When your faculty gives you an assignment, it shows here.',
      }}
      errorTitle="Couldn't load assignments"
      testID="practice.assignments"
    >
      {items => (
        <View style={styles.list}>
          {items.map(a => {
            const cta = a.done ? 'Open again' : 'Open';
            return (
              <Card
                key={a.id}
                style={styles.card}
                testID={`practice.assignment.${a.id}`}
              >
                <Tag label={a.status} tone={STATUS_TAG[a.tone]} />
                <Text variant="title">{a.title}</Text>
                <Text color="textSecondary">{a.meta}</Text>
                <Button
                  label={cta}
                  variant="primaryOutline"
                  onPress={() =>
                    navigation.navigate('Assignment', {
                      assignmentId: a.id,
                      backLabel: 'Assignments',
                    })
                  }
                  accessibilityLabel={`${cta}: ${a.title}`}
                  style={styles.button}
                  testID={`practice.assignment.${a.id}.open`}
                />
              </Card>
            );
          })}
        </View>
      )}
    </TabBody>
  );
}

const useStyles = makeStyles(() => ({
  list: { gap: 18 },
  card: { gap: 8 },
  button: { marginTop: 8 },
}));
