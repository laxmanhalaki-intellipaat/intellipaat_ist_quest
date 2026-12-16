import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useAppDispatch } from '@store/hooks';
import { radii } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  toast,
  useDevScroll,
} from '@ui';
import { AskDrawer } from '../../components/AskDrawer';
import { MentorHead } from '../../components/MentorCards';
import { P, T } from '../../components/proto';
import {
  ThreadRow,
  ThreadTabs,
  type ThreadTab,
} from '../../components/ThreadList';
import { useMentor } from '../../hooks/useMentor';
import type { AskContext } from '../../models/mentor.types';
import { askQuestion } from '../../store/mentor.slice';
import { openCounts } from '../../utils/threadStatus';

const SOMETHING_ELSE: AskContext = {
  key: 'other',
  title: 'Something else',
  subtitle: 'General question',
  threadId: null,
};

/**
 * My mentor (prototype V.doubts, phone layout): mentor head, then the
 * Tasks / Questions card. (The goal / check-in / notes cards are hidden in
 * the final prototype: `.mov{display:none}`.)
 */
export function MentorScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const m = useMentor();
  const [tab, setTab] = useState<ThreadTab>('tasks');
  const [asking, setAsking] = useState(false);
  const devScroll = useDevScroll();

  let body;
  if (m.loading) {
    body = (
      <View style={styles.stack} testID="mentor.loading">
        <Skeleton height={110} radius={radii.lg} />
        <Skeleton height={190} radius={radii.lg} />
        <Skeleton height={260} radius={radii.lg} />
      </View>
    );
  } else if (m.failed || !m.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your mentor"
          message={m.error ?? 'Check your connection and try again.'}
          onRetry={m.retry}
          testID="mentor.error"
        />
      </Card>
    );
  } else {
    const d = m.data;
    const list = d.threads.filter(t =>
      tab === 'tasks' ? t.type === 'task' : t.type === 'question',
    );
    body = (
      <>
        <MentorHead mentor={d.mentor} onAsk={() => setAsking(true)} />
        <Card clip testID="mentor.threads">
          <ThreadTabs
            active={tab}
            counts={openCounts(d.threads)}
            onChange={setTab}
          />
          <View style={styles.list}>
            {list.length === 0 ? (
              <Text style={[T.sm, T.mut, styles.empty]}>Nothing here yet.</Text>
            ) : (
              list.map(t => (
                <ThreadRow
                  key={t.id}
                  thread={t}
                  onPress={() =>
                    navigation.navigate('MentorThread', { threadId: t.id })
                  }
                />
              ))
            )}
          </View>
        </Card>

        <AskDrawer
          visible={asking}
          mentorFirstName={d.mentor.firstName}
          contexts={[SOMETHING_ELSE]}
          onClose={() => setAsking(false)}
          onSend={async (_ctx, text) => {
            const result = await dispatch(askQuestion(text));
            if (askQuestion.fulfilled.match(result)) {
              setTab('questions');
              return result.payload.id;
            }
            toast.error(result.payload ?? "Couldn't send. Try again.");
            return null;
          }}
          onView={threadId => navigation.navigate('MentorThread', { threadId })}
        />
      </>
    );
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <Button
          label="Back"
          icon={ArrowLeft}
          variant="outline"
          size="sm"
          onPress={navigation.goBack}
          testID="mentor.back"
        />
      }
      testID="mentor.screen"
    >
      <ScrollView
        key={m.loading ? 'loading' : 'ready'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          m.data ? (
            <RefreshControl
              refreshing={m.refreshing}
              onRefresh={m.refresh}
              tintColor={P.or}
              colors={[P.or]}
            />
          ) : undefined
        }
      >
        {body}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 48 },
  stack: { gap: 16 },
  // .dleft list: 6 above and below the rows (rows carry the side inset)
  list: { paddingVertical: 6 },
  empty: { padding: 24, textAlign: 'center' },
});
