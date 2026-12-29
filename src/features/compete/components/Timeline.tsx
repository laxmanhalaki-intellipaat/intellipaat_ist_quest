import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import type { TimelineStep } from '../models/compete.types';

type Props = { steps: TimelineStep[]; testID?: string };

const STATE_LABEL = {
  done: 'done',
  now: 'happening now',
  next: 'coming up',
} as const;

/**
 * Thin grey rail with 12px dots: done solid green, now solid orange, next a
 * hollow grey ring.
 */
export function Timeline({ steps, testID }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.tl} testID={testID}>
      <View style={styles.rail} />
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <View
            key={`${s.title}-${i}`}
            style={[styles.step, !last && styles.stepGap]}
            accessible
            accessibilityLabel={`${s.title}, ${STATE_LABEL[s.state]}. ${
              s.detail
            }`}
            testID={testID ? `${testID}.${i}` : undefined}
          >
            <View
              style={[
                styles.dot,
                s.state === 'done' && styles.dotDone,
                s.state === 'now' && styles.dotNow,
              ]}
            />
            <Text variant="bodyStrong">{s.title}</Text>
            {s.detail ? (
              <Text variant="caption" color="textSecondary">
                {s.detail}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  tl: { paddingLeft: 22 },
  rail: {
    position: 'absolute',
    left: 5,
    top: 10,
    // ends behind the last dot
    bottom: 26,
    width: 2,
    backgroundColor: t.colors.border,
  },
  step: {},
  stepGap: { paddingBottom: 10 },
  dot: {
    position: 'absolute',
    left: -22,
    top: 3,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  dotDone: {
    borderColor: t.colors.success,
    backgroundColor: t.colors.success,
  },
  dotNow: {
    borderColor: t.colors.primary,
    backgroundColor: t.colors.primary,
  },
}));
