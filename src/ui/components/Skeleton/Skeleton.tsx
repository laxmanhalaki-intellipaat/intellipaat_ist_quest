import React, { useEffect } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { makeStyles } from '@theme';

type Props = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * One pulse shared by every mounted skeleton, so blocks breathe in step
 * instead of drifting apart. Starts with the first skeleton, stops with the last.
 */
const pulse = new Animated.Value(1);
const PULSE_MS = 900;
const pulseLoop = Animated.loop(
  Animated.sequence([
    Animated.timing(pulse, {
      toValue: 0.5,
      duration: PULSE_MS,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }),
    Animated.timing(pulse, {
      toValue: 1,
      duration: PULSE_MS,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }),
  ]),
);
let mounted = 0;
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then(v => {
    reduceMotion = v;
  })
  .catch(() => {});

function retainPulse() {
  mounted += 1;
  if (mounted === 1 && !reduceMotion) pulseLoop.start();
  return () => {
    mounted -= 1;
    if (mounted === 0) {
      pulseLoop.stop();
      pulse.setValue(1);
    }
  };
}

/** Pulsing placeholder block. */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 6,
  style,
  testID,
}: Props) {
  const styles = useStyles();
  useEffect(retainPulse, []);

  return (
    <Animated.View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.block,
        { width, height, borderRadius: radius, opacity: pulse },
        style,
      ]}
    />
  );
}

const useStyles = makeStyles(t => ({
  block: { backgroundColor: t.colors.skeleton },
}));
