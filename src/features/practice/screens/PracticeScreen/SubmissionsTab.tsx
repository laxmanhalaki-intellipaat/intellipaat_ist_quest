import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, Code } from 'lucide-react-native';
import { View } from 'react-native';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import { STATUS_TAG, Tag } from '../../components/Proto';
import { useSubmissions } from '../../hooks/useSubmissions';
import { useTabRefresh, type TabRefresh } from '../../hooks/useTabRefresh';
import { TabBody } from './TabBody';

/**
 * "My submissions" (web: a table with #, problem, where, verdict, language and
 * time): the same facts as rows; each opens the submission.
 */
export function SubmissionsTab({ tabRefresh }: { tabRefresh: TabRefresh }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const q = useSubmissions();
  useTabRefresh(tabRefresh, q.refresh);
  useRefreshOnReturn(q.refresh, 'submissions');
  return (
    <TabBody
      query={q}
      isEmpty={d => d.items.length === 0}
      empty={{
        icon: Code,
        title: 'No submissions yet',
        message: 'Submit an answer to any problem and it shows here.',
      }}
      errorTitle="Couldn't load your submissions"
      testID="practice.submissions"
    >
      {d => (
        <Card>
          <Text variant="title">My submissions</Text>
          {d.items.map((s, i) => (
            <Touchable
              key={s.id}
              onPress={() =>
                navigation.navigate('Submission', { submissionId: s.id })
              }
              accessibilityRole="button"
              accessibilityLabel={`${s.title}, ${s.verdict}, ${s.meta}, ${s.when}`}
              style={[styles.row, i > 0 && styles.divider]}
              testID={`practice.submission.${s.id}`}
            >
              <View style={styles.texts}>
                <View style={styles.top}>
                  <Text variant="cardTitle" style={styles.title}>
                    {s.title}
                  </Text>
                  <Tag label={s.verdict} tone={STATUS_TAG[s.tone]} />
                </View>
                <Text variant="caption" color="textSecondary">
                  {s.meta}
                </Text>
                <Text variant="caption" color="textSecondary">
                  {s.when}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </Touchable>
          ))}
          {q.hasMore ? (
            <Button
              label="Show more"
              variant="primaryOutline"
              onPress={q.loadMore}
              loading={q.loadingMore}
              disabled={q.refreshing}
              style={styles.more}
              testID="practice.submissions.more"
            />
          ) : null}
        </Card>
      )}
    </TabBody>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  texts: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  more: { marginTop: 8 },
}));
