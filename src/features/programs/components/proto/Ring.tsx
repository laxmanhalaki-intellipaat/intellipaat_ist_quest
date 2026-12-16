import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { typography } from '@theme';
import { Text } from '@ui';
import { P, T } from './proto';

type Props = {
  value: number;
  size: number;
  inner: number;
  label: string;
  /** label size: stat for the big goal ring, cardTitle for small ones */
  variant?: 'stat' | 'cardTitle';
};

/** .ring: purple conic fill on #F3F5F9, white inner disc with the value. */
export function Ring({
  value,
  size,
  inner,
  label,
  variant = 'cardTitle',
}: Props) {
  const stroke = (size - inner) / 2;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={label}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={P.soft}
          strokeWidth={stroke}
          fill={P.card}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={P.pu}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c * Math.max(0, Math.min(1, value))} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.centre}>
        <Text style={[typography[variant], T.ink]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
