import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { motion } from '@theme';

export type TouchableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  feedback?: 'opacity' | 'none';
};

const pressedOpacity = { opacity: motion.pressedOpacity };

/** Pressable with consistent press feedback, a11y role and a 44-pt friendly hitSlop. */
export function Touchable({
  style,
  pressedStyle,
  feedback = 'opacity',
  hitSlop = 8,
  accessibilityRole = 'button',
  ...rest
}: TouchableProps) {
  return (
    <Pressable
      hitSlop={hitSlop}
      accessibilityRole={accessibilityRole}
      style={({ pressed }) => [
        style,
        pressed && feedback === 'opacity' && pressedOpacity,
        pressed && pressedStyle,
      ]}
      {...rest}
    />
  );
}
