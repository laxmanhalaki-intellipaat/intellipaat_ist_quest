import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Chip, Text } from '@ui';
import { clockLabel, formatClock } from '../utils/compete';
import { tagStyle } from './tagStyle';

type Props = {
  title: string;
  /** "Byte Brigade · 2 of 5 solved" */
  subtitle: string;
  secondsLeft: number;
  /** prefix for the clock and subtitle ids */
  testID: string;
};

/**
 * Top of the live card and of the contest room: Live tag · "Time left", then
 * the title and team line with the ticking clock on the right.
 */
export function ContestHero({ title, subtitle, secondsLeft, testID }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <View style={styles.top}>
        {secondsLeft === 0 ? (
          <Chip label="Ended" style={tagStyle} />
        ) : (
          <View style={[styles.live, tagStyle]}>
            <View style={styles.dot} />
            <Text variant="chip" color="dangerText">
              Live
            </Text>
          </View>
        )}
        <Text variant="caption" color="textSecondary">
          Time left
        </Text>
      </View>
      <View style={styles.main}>
        <View style={styles.text}>
          <Text variant="headline" accessibilityRole="header">
            {title}
          </Text>
          <Text
            variant="caption"
            color="textSecondary"
            testID={`${testID}.team`}
          >
            {subtitle}
          </Text>
        </View>
        <Text
          style={styles.clock}
          accessibilityLabel={clockLabel(secondsLeft)}
          testID={`${testID}.clock`}
        >
          {formatClock(secondsLeft)}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: { gap: t.space.sm },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: t.radii.pill,
    backgroundColor: t.colors.dangerSoft,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: t.colors.dangerText,
  },
  main: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  text: { flex: 1, gap: 2 },
  clock: { ...t.typography.countdown, color: t.colors.textPrimary },
}));
