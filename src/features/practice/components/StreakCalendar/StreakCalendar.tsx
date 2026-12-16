import React from 'react';
import { Flame } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, Text } from '@ui';
import type {
  CalendarDayState,
  StreakCalendar as Calendar,
} from '../../models/practice.types';
import { Help, Tag } from '../Proto';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const STATE_LABEL: Record<CalendarDayState, string> = {
  qualified: ' · qualified',
  today: '',
  holiday: ' · holiday, not counted',
  open: '',
};

/** Daily quests: month calendar (`.mcal`), legend and streak stats (`.stat2`). */
export function StreakCalendar({
  calendar: c,
  month = 'Dec',
}: {
  calendar: Calendar;
  month?: string;
}) {
  const styles = useStyles();
  const cells: (Calendar['days'][number] | null)[] = [
    ...Array.from({ length: c.leadingBlanks }, () => null),
    ...c.days,
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );

  return (
    <Card testID="practice.calendar">
      <View style={styles.calw}>
        <View>
          <View style={styles.head}>
            <Text variant="title" style={styles.h3}>
              {c.monthLabel}
            </Text>
            <Tag
              label={`${c.currentStreak}-day streak`}
              tone="or"
              icon={Flame}
            />
          </View>
          <View style={styles.grid}>
            <View style={styles.week}>
              {WEEKDAYS.map((d, i) => (
                <Text key={i} style={[styles.cell, styles.wd]}>
                  {d}
                </Text>
              ))}
            </View>
            {weeks.map((week, w) => (
              <View key={w} style={styles.week}>
                {week.map((day, i) =>
                  day ? (
                    <View
                      key={i}
                      style={[styles.cell, styles.cd, styles[day.state]]}
                      accessible
                      accessibilityLabel={`${day.day} ${month}${
                        STATE_LABEL[day.state]
                      }`}
                      testID={`practice.calendar.day.${day.day}`}
                    >
                      <Text style={[styles.cdText, styles[`${day.state}Text`]]}>
                        {day.day}
                      </Text>
                    </View>
                  ) : (
                    <View key={i} style={styles.cell} />
                  ),
                )}
              </View>
            ))}
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.lg, styles.lgQ]} />
              <Text variant="caption" color="textSecondary">
                Qualified day
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.lg, styles.lgT]} />
              <Text variant="caption" color="textSecondary">
                Today
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.lg, styles.lgH]} />
              <Text variant="caption" color="textSecondary">
                Holiday, not counted
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.side}>
          <Stat value={`${c.currentStreak} days`} label="Current streak" />
          <Stat value={`${c.bestStreak} days`} label="Best streak" />
          <Stat value={String(c.questsCompleted)} label="Quests completed" />
          <Help>
            College holidays and approved leave never break your streak.
          </Help>
        </View>
      </View>
    </Card>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  calw: { gap: 28 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  h3: { flex: 1 },
  grid: { gap: 8 },
  week: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1, aspectRatio: 1, maxHeight: 46 },
  wd: {
    aspectRatio: undefined,
    textAlign: 'center',
    ...t.typography.label,
    color: t.colors.textSecondary,
  },
  cd: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cdText: {
    ...t.typography.bodyStrong,
    color: t.colors.textSecondary,
  },
  qualified: { backgroundColor: t.colors.primary },
  qualifiedText: { color: t.colors.onPrimary },
  today: { borderWidth: 3, borderColor: t.colors.primary },
  todayText: { color: t.colors.textPrimary },
  holiday: { backgroundColor: t.colors.secondarySoft },
  holidayText: { color: t.colors.secondary },
  open: {},
  openText: {},
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lg: { width: 12, height: 12, borderRadius: 4 },
  lgQ: { backgroundColor: t.colors.primary },
  lgT: { borderWidth: 2, borderColor: t.colors.primary },
  lgH: { backgroundColor: t.colors.secondarySoft },
  side: { gap: 12 },
  stat: {
    backgroundColor: t.colors.surfaceMuted,
    borderRadius: t.radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  statValue: {
    ...t.typography.stat,
    color: t.colors.textPrimary,
  },
}));
