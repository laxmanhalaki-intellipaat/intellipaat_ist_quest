import React from 'react';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import { Card, ErrorState, Skeleton, Text } from '@ui';
import { learnPathApi } from '../../api/learnPath.api';

/** Learn XP history (/lp/xp-ledger): each entry with its amount and reason. */
export function LedgerPanel() {
  const styles = useStyles();
  const q = useAsyncData(() => learnPathApi.ledger());
  if (q.loading) return <Skeleton height={200} radius={16} />;
  if (q.failed || !q.data)
    return (
      <Card>
        <ErrorState
          title="Couldn't load your XP history"
          message={q.error}
          onRetry={q.retry}
          testID="lpLedger.error"
        />
      </Card>
    );
  const d = q.data;
  return (
    <Card testID="lpLedger">
      <View style={styles.head}>
        <Text variant="title" style={styles.flex}>
          XP history
        </Text>
        <Text variant="bodyStrong" color="textSecondary">
          {`${d.total} XP in total`}
        </Text>
      </View>
      {d.entries.length === 0 ? (
        <Text variant="body" color="textSecondary">
          No XP yet. Finish an exercise to earn your first XP.
        </Text>
      ) : (
        d.entries.map((e, i) => (
          <View
            key={e.key}
            style={[styles.row, i > 0 && styles.divider]}
            testID={`lpLedger.entry.${i}`}
          >
            <View style={styles.flex}>
              <Text variant="cardTitle">{e.detail ?? e.label}</Text>
              <Text variant="caption" color="textSecondary">
                {[e.detail ? e.label : null, e.date]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <Text
              variant="bodyStrong"
              color={e.amount >= 0 ? 'success' : 'danger'}
            >
              {`${e.amount >= 0 ? '+' : ''}${e.amount} XP`}
            </Text>
          </View>
        ))
      )}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: t.space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: t.space.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.divider },
}));
