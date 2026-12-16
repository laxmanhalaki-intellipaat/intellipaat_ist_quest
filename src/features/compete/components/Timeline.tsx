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
 * Prototype `.tl`: grey 2px rail 9 from the left; 16px dots — done green with
 * a white inner ring, now orange 3px ring, next grey ring. 18 between steps.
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
            >
              {s.state === 'done' ? <View style={styles.dotCore} /> : null}
            </View>
            <Text variant="bodyStrong">{s.title}</Text>
            <Text variant="body" color="textSecondary">
              {s.detail}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  tl: { paddingLeft: 32 },
  rail: {
    position: 'absolute',
    left: 9,
    top: 10,
    bottom: 10,
    width: 2,
    borderRadius: 2,
    backgroundColor: t.colors.border,
  },
  step: {},
  stepGap: { paddingBottom: 18 },
  dot: {
    position: 'absolute',
    left: -29,
    top: 3,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { borderColor: t.colors.success },
  dotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: t.colors.success,
  },
  dotNow: { borderColor: t.colors.primary, borderWidth: 3 },
}));
