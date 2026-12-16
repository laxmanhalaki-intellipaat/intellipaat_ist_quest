import React from 'react';
import { ArrowRight } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, Card, Text } from '@ui';
import { useCountdown } from '../hooks/useCountdown';
import type { LiveContest } from '../models/compete.types';
import { clockLabel, formatClock } from '../utils/compete';
import { tagStyle } from './tagStyle';

type Props = { live: LiveContest; onJoin: () => void };

/**
 * "Happening now" (prototype `.card.livec`): Live tag with a red dot, title and
 * team line; below, right-aligned, "Time left", the ticking clock and the button.
 */
export function LiveContestCard({ live, onJoin }: Props) {
  const styles = useStyles();
  const left = useCountdown(live.secondsLeft);
  return (
    <Card style={styles.card} testID="compete.live">
      <View>
        <View style={[styles.live, tagStyle]}>
          <View style={styles.dot} />
          <Text variant="chip" color="dangerText">
            Live
          </Text>
        </View>
        <Text variant="headline" style={styles.title}>
          {live.title}
        </Text>
        <Text variant="body" color="textSecondary" style={styles.sub}>
          {`Your team ${live.team} is in · ${live.solved} of ${live.total} solved so far`}
        </Text>
      </View>
      <View style={styles.right}>
        <View accessible accessibilityLabel={clockLabel(left)}>
          <Text variant="caption" color="textSecondary" style={styles.end}>
            Time left
          </Text>
          <Text style={styles.clock} testID="compete.live.clock">
            {formatClock(left)}
          </Text>
        </View>
        <Button
          label="Join your team"
          trailingIcon={ArrowRight}
          onPress={onJoin}
          style={styles.join}
          testID="compete.live.join"
        />
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  // prototype .livec: 18 between the two blocks
  card: { gap: 18 },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: t.radii.pill,
    backgroundColor: t.colors.dangerSoft,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.dangerText,
  },
  title: { marginTop: 10 },
  sub: { marginTop: 6 },
  right: { alignItems: 'flex-end' },
  end: { textAlign: 'right' },
  clock: {
    ...t.typography.countdown,
    color: t.colors.textPrimary,
    textAlign: 'right',
  },
  join: { marginTop: t.space.md },
}));
