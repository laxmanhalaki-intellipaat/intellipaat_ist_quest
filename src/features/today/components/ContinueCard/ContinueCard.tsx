import React from 'react';
import { ArrowRight } from 'lucide-react-native';
import { View } from 'react-native';
import { featureFlags } from '@config/featureFlags';
import { makeStyles } from '@theme';
import { Button, Text } from '@ui';
import type { ContinueItem } from '../../models/today.types';

type Props = { item: ContinueItem; onResume: () => void };

/** Purple `.card.cont`: the last problem with a saved draft. */
export function ContinueCard({ item, onResume }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.card} testID="today.continue">
      <View>
        <Text variant="headline" color="onSecondary">
          Continue where you left off
        </Text>
        <Text variant="body" color="onSecondary" style={styles.sub}>
          {item.title} · {item.subtitle}
        </Text>
      </View>
      <Button
        label={featureFlags.mobileCoding ? 'Resume' : 'View'}
        trailingIcon={ArrowRight}
        onPress={onResume}
        accessibilityLabel={`${featureFlags.mobileCoding ? 'Resume' : 'View'} ${
          item.title
        }`}
        testID="today.continue.resume"
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  // prototype computed: #5B55DD fill (+ a soft wave image), r10, card padding tokens
  card: {
    gap: 18,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderRadius: t.radii.lg,
    backgroundColor: '#5B55DD',
    ...t.shadows.card,
  },
  sub: { opacity: 0.85, marginTop: t.space.xs },
}));
