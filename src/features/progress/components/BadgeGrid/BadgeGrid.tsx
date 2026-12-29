import React from 'react';
import {
  Award,
  Bug,
  Code,
  Database,
  Flame,
  GitPullRequest,
  Layers,
  Star,
  Target,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text } from '@ui';
import type { Badge, BadgeIcon, BadgeTone } from '../../models/progress.types';
import { Tag } from '../proto';

const ICONS: Record<BadgeIcon, LucideIcon> = {
  code: Code,
  star: Star,
  flame: Flame,
  bug: Bug,
  users: Users,
  git: GitPullRequest,
  database: Database,
  target: Target,
  trophy: Trophy,
  layers: Layers,
  award: Award,
};
const SOFT = {
  secondary: 'secondarySoft',
  primary: 'primaryMuted',
  danger: 'dangerSoft',
  success: 'successSoft',
  warning: 'warningSoft',
} as const;
const FG = {
  secondary: 'secondary',
  primary: 'primary',
  danger: 'danger',
  success: 'success',
  warning: 'warningText',
} as const;

/** Prototype badges grid (auto-fill 170 → two columns on phones): `.card.badge`, locked medals grey at 40 %. */
export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.grid}>
      {badges.map(b => {
        const Icon = ICONS[b.icon];
        const tone: BadgeTone = b.tone;
        return (
          <Card
            key={b.id}
            style={[styles.column, styles.badge]}
            accessible
            accessibilityLabel={`${b.name}, ${
              b.earned ? 'earned' : 'not earned yet'
            }: ${b.description}`}
            testID={`progress.badge.${b.id}`}
          >
            <View
              style={[
                styles.medal,
                b.earned
                  ? { backgroundColor: colors[SOFT[tone]] }
                  : [styles.locked, { backgroundColor: colors.surfaceMuted }],
              ]}
            >
              <Icon
                size={28}
                color={b.earned ? colors[FG[tone]] : colors.textSecondary}
              />
            </View>
            <Text variant="cardTitle" align="center">
              {b.name}
            </Text>
            <Text variant="body" color="textSecondary" align="center">
              {b.description}
            </Text>
            {/* pinned to the card's bottom so a row lines up whatever the text length */}
            <View style={styles.status}>
              {b.earned ? (
                <Tag label="Earned" tone="gr" style={styles.center} />
              ) : (
                <View
                  style={styles.bar}
                  accessibilityRole="progressbar"
                  accessibilityValue={{ min: 0, max: 100, now: b.progress }}
                >
                  <View style={[styles.fill, { width: `${b.progress}%` }]} />
                </View>
              )}
            </View>
          </Card>
        );
      })}
      {/* keeps an odd last badge one column wide */}
      {badges.length % 2 ? <View style={styles.column} /> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  column: { flexBasis: '40%', flexGrow: 1 },
  badge: { alignItems: 'center', gap: 8 },
  status: { alignSelf: 'stretch', marginTop: 'auto' },
  center: { alignSelf: 'center' },
  locked: { opacity: 0.4 },
  medal: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    alignSelf: 'stretch',
    height: 6,
    borderRadius: 10,
    backgroundColor: t.colors.divider,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: t.colors.secondary,
  },
}));
