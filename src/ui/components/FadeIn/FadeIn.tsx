import React, { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import { motion } from '@theme';

type Props = {
  children: ReactNode;
  /** ms; default motion.normal */
  duration?: number;
  /** start this many px lower and rise into place */
  offset?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Fades (and slightly lifts) its children in on mount — e.g. content replacing
 * a skeleton. Remount with a new `key` to play it again.
 */
export function FadeIn({
  children,
  duration = motion.normal,
  offset = 6,
  style,
  testID,
}: Props) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [progress, duration]);

  return (
    <Animated.View
      testID={testID}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [offset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
