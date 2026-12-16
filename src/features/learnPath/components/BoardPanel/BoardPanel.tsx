import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import {
  Card,
  ErrorState,
  IconButton,
  SegmentedControl,
  Skeleton,
  Text,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import type { LpBoardRow } from '../../models/learnPath.types';

type Mode = 'overall' | 'weekly';

/** Learn leaderboard: the semester (overall) or one week, with week paging. */
export function BoardPanel() {
  const styles = useStyles();
  const [mode, setMode] = useState<Mode>('overall');
  const [week, setWeek] = useState(0);
  const q = useAsyncData(() => learnPathApi.board(mode, week), [mode, week]);
  const b = q.data;

  const row = (r: LpBoardRow) => (
    <View
      key={`${r.rank}-${r.name}`}
      style={[styles.row, r.isMe ? styles.me : styles.divider]}
      accessible
      accessibilityLabel={`Rank ${r.rank}, ${r.isMe ? 'you' : r.name}, ${
        r.score
      } XP`}
      testID={r.isMe ? 'lpBoard.me' : `lpBoard.row.${r.rank}`}
    >
      <Text variant={r.isMe ? 'bodyStrong' : 'body'} style={styles.rank}>
        {`#${r.rank}`}
      </Text>
      <View style={styles.flex}>
        <Text variant={r.isMe ? 'bodyStrong' : 'body'} numberOfLines={1}>
          {r.isMe ? `${r.name} (you)` : r.name}
        </Text>
        {r.className ? (
          <Text variant="caption" color="textSecondary">
            {r.className}
          </Text>
        ) : null}
      </View>
      <Text variant={r.isMe ? 'bodyStrong' : 'body'} style={styles.num}>
        {`${r.score} XP`}
      </Text>
    </View>
  );

  return (
    <View style={styles.gap} testID="lpBoard">
      <SegmentedControl
        segments={[
          { key: 'overall', label: 'Overall' },
          { key: 'weekly', label: 'This week' },
        ]}
        active={mode}
        onChange={k => {
          setMode(k);
          setWeek(0);
        }}
        fullWidth
        testID="lpBoard.mode"
      />
      {q.loading ? (
        <Skeleton height={200} radius={16} />
      ) : q.failed || !b ? (
        <Card>
          <ErrorState
            title="Couldn't load the leaderboard"
            message={q.error}
            onRetry={q.retry}
            testID="lpBoard.error"
          />
        </Card>
      ) : (
        <Card clip>
          <View style={styles.head}>
            {mode === 'weekly' ? (
              <IconButton
                icon={ChevronLeft}
                onPress={() => setWeek(w => w - 1)}
                disabled={!b.canGoBack}
                accessibilityLabel="Previous week"
                testID="lpBoard.prev"
              />
            ) : null}
            <View style={styles.flex}>
              <Text variant="subtitle" testID="lpBoard.title">
                {b.title}
              </Text>
              {b.rangeLabel ? (
                <Text variant="caption" color="textSecondary">
                  {b.rangeLabel}
                </Text>
              ) : null}
            </View>
            {mode === 'weekly' ? (
              <IconButton
                icon={ChevronRight}
                onPress={() => setWeek(w => w + 1)}
                disabled={!b.canGoForward}
                accessibilityLabel="Next week"
                testID="lpBoard.next"
              />
            ) : null}
          </View>
          <Text
            variant="bodyStrong"
            style={styles.summary}
            testID="lpBoard.summary"
          >
            {b.summary}
          </Text>
          {b.rows.length === 0 ? (
            <Text variant="body" color="textSecondary" style={styles.empty}>
              Nobody has earned XP here yet.
            </Text>
          ) : (
            b.rows.map(row)
          )}
          {b.unranked.length > 0 ? (
            <Text variant="caption" color="textSecondary" style={styles.empty}>
              {`Not ranked yet: ${b.unranked.join(', ')}`}
            </Text>
          ) : null}
        </Card>
      )}
      {mode === 'weekly' ? (
        <Text variant="caption" color="textSecondary">
          Weeks run Monday to Sunday, India time.
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  gap: { gap: t.space.md },
  flex: { flex: 1, minWidth: 0 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingTop: t.layout.cardPaddingY,
  },
  summary: {
    paddingHorizontal: t.layout.cardPaddingX,
    paddingTop: t.space.xs,
    paddingBottom: t.space.md,
  },
  empty: {
    paddingHorizontal: t.layout.cardPaddingX,
    paddingBottom: t.layout.cardPaddingY,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: t.space.md,
    paddingHorizontal: t.layout.cardPaddingX,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.divider },
  me: {
    backgroundColor: t.colors.primarySoft,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.primary,
    paddingLeft: t.layout.cardPaddingX - 3,
  },
  rank: { width: 36 },
  num: { textAlign: 'right', fontVariant: ['tabular-nums'] },
}));
