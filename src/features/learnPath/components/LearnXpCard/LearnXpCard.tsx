import React from 'react';
import { Flame, Zap } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, ProgressBar, Text } from '@ui';
import { plural } from '../../api/learnPath.mappers';
import type { LpHome } from '../../models/learnPath.types';

type Props = { home: LpHome };

/** Learn XP: level + progress to the next one, total, this week, streak. */
export function LearnXpCard({ home }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { level, streak } = home;
  const stats = [
    { label: 'Total XP', value: String(home.totalXp), id: 'total' },
    { label: 'This week', value: `${home.weeklyXp} XP`, id: 'week' },
    {
      label: `Streak · best ${streak.best}`,
      value: plural(streak.current, 'day'),
      id: 'streak',
    },
  ];
  return (
    <Card testID="learnPath.xp">
      <View style={styles.head}>
        <View style={styles.badge}>
          <Zap size={18} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="title" testID="learnPath.level">
            {`Level ${level.number} · ${level.title}`}
          </Text>
          <Text variant="caption" color="textSecondary">
            {level.requiredXp > 0
              ? `${level.currentXp} / ${level.requiredXp} XP to level ${
                  level.number + 1
                }`
              : 'Top level reached'}
          </Text>
        </View>
      </View>
      <ProgressBar
        value={level.progress}
        width="100%"
        height={8}
        accessibilityLabel={`Level progress ${Math.round(
          level.progress * 100,
        )}%`}
      />
      <View style={styles.stats}>
        {stats.map(s => (
          <View
            key={s.id}
            style={styles.stat}
            accessible
            accessibilityLabel={`${s.label}: ${s.value}`}
            testID={`learnPath.stat.${s.id}`}
          >
            <View style={styles.statValue}>
              {s.id === 'streak' ? (
                <Flame size={16} color={colors.primary} />
              ) : null}
              <Text variant="headline">{s.value}</Text>
            </View>
            <Text variant="caption" color="textSecondary">
              {s.label}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    marginBottom: t.space.md,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.primarySoft,
  },
  stats: { flexDirection: 'row', marginTop: t.space.lg },
  stat: { flex: 1, gap: 2 },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
}));
