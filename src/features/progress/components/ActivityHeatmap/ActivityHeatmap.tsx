import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { toWeeks } from '../../utils/progress';

type LevelKey = 'l30' | 'l60' | 'l100';

/**
 * Prototype `.heat`: 7 rows, one column per week (equal widths), 16 high cells, radius 4, gap 3; purple mixed into soft by level.
 * Today (the last day) matches the web's `qst-heat-d--today`: an orange outline until it counts, then a normal fill.
 */
export function ActivityHeatmap({ days }: { days: number[] }) {
  const styles = useStyles();
  const weeks = toWeeks(days);
  const active = days.filter(d => d > 0).length;
  const lastWeek = weeks.length - 1;
  const todayDone = (days[days.length - 1] ?? 0) > 0;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Activity for the last ${
        weeks.length
      } weeks: you solved problems on ${active} of ${days.length} days. ${
        todayDone ? 'Today counts already.' : 'Nothing yet today.'
      }`}
      testID="progress.heatmap"
    >
      {weeks.map((w, wi) => (
        <View key={wi} style={styles.col}>
          {w.map((d, di) => {
            const isToday = wi === lastWeek && di === w.length - 1;
            return (
              <View
                key={di}
                style={[styles.cell, isToday && d === 0 && styles.today]}
                testID={isToday ? 'progress.heatmap.today' : undefined}
              >
                {d > 0 ? (
                  <View
                    style={[
                      styles.fill,
                      styles[`l${d}` as LevelKey] ?? styles.l100,
                    ]}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: 3 },
  col: { flex: 1, gap: 3 },
  cell: {
    height: 16,
    borderRadius: 4,
    backgroundColor: t.colors.surfaceMuted,
    overflow: 'hidden',
  },
  /** Web `qst-heat-d--today`: empty square with a brand-orange ring. */
  today: {
    backgroundColor: t.colors.surface,
    borderWidth: 2,
    borderColor: t.colors.primary,
  },
  fill: { flex: 1, backgroundColor: t.colors.secondary },
  l30: { opacity: 0.3 },
  l60: { opacity: 0.6 },
  l100: { opacity: 1 },
}));
