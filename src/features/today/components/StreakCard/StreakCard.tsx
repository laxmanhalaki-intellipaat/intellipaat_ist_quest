import React from 'react';
import { Flame, Info } from 'lucide-react-native';
import { Alert, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { Streak } from '../../models/today.types';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const STREAK_RULE =
  'A day counts when you get at least one accepted answer. Holidays and approved leave do not break your streak.';

/** Streak: days, best, this week's dots, and what keeps it going tonight. */
export function StreakCard({ streak }: { streak: Streak }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const todayCounts = streak.week[streak.todayIndex];
  return (
    <Card testID="today.streak">
      <Text variant="stat" testID="today.streak.days">
        {streak.days} days
      </Text>
      <View style={styles.bestRow}>
        <Text variant="body" color="textSecondary">
          Your best is {streak.best}
        </Text>
        <Touchable
          onPress={() => Alert.alert('How streaks work', STREAK_RULE)}
          accessibilityRole="button"
          accessibilityLabel="How streaks work"
          style={styles.tip}
          testID="today.streak.info"
        >
          <Info size={16} color={colors.textSecondary} />
        </Touchable>
      </View>

      <View style={styles.dots}>
        {DAYS.map((d, i) => {
          const today = i === streak.todayIndex;
          const kept = streak.week[i];
          return (
            <View key={i} style={styles.day}>
              <View
                style={[
                  styles.dot,
                  kept && styles.dotKept,
                  today && !kept && styles.dotToday,
                ]}
              >
                {today || kept ? (
                  <Flame
                    size={14}
                    color={kept ? colors.onPrimary : colors.textSecondary}
                  />
                ) : null}
              </View>
              <Text variant="caption" color="textSecondary">
                {d}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.help}>
        <Text variant="body" style={styles.flex} testID="today.streak.help">
          {todayCounts ? (
            'Today already counts. Nice work.'
          ) : (
            <>
              Solve 1 problem before{' '}
              <Text variant="bodyStrong">{streak.deadline}</Text> to make it{' '}
              {streak.days + 1}.
            </>
          )}
        </Text>
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  bestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.xs,
    marginTop: t.space.xs,
  },
  tip: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  // .dots: 7 columns, 30 discs, 4 gap to the letter
  dots: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: t.space.lg,
  },
  day: { flex: 1, alignItems: 'center', gap: t.space.xs },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  dotKept: { backgroundColor: t.colors.primary },
  dotToday: {
    backgroundColor: t.colors.surface,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: t.colors.primary,
  },
  // .help in today: 3px purple rule on the left, 15 pt text
  help: {
    flexDirection: 'row',
    marginTop: t.space.lg,
    paddingVertical: 2,
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.secondary,
  },
}));
