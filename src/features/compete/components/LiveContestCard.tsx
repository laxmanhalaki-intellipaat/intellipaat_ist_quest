import React from 'react';
import { ArrowRight } from 'lucide-react-native';
import { makeStyles } from '@theme';
import { Button, Card } from '@ui';
import { useCountdown } from '../hooks/useCountdown';
import type { LiveContest } from '../models/compete.types';
import { ContestHero } from './ContestHero';

type Props = { live: LiveContest; onJoin: () => void };

/** "Happening now": Live tag, title, team line and clock, full-width button. */
export function LiveContestCard({ live, onJoin }: Props) {
  const styles = useStyles();
  const left = useCountdown(live.secondsLeft);
  return (
    <Card style={styles.card} testID="compete.live">
      <ContestHero
        title={live.title}
        subtitle={`${live.team} · ${live.solved} of ${live.total} solved`}
        secondsLeft={left}
        testID="compete.live"
      />
      <Button
        label="Join your team"
        trailingIcon={ArrowRight}
        onPress={onJoin}
        testID="compete.live.join"
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({ card: { gap: t.space.md } }));
