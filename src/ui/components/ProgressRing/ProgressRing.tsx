import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';

type Props = {
  /** 0 – 1 (clamped) */
  value: number;
  size?: number;
  stroke?: number;
  color?: ColorToken;
  /** arc ends; prototype rings are square ('butt') */
  cap?: 'butt' | 'round';
  /** centre content; defaults to nothing */
  label?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
};

/** Circular progress (Today's plan "2/3", weekly goal, scores). */
export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  color = 'secondary',
  cap = 'butt',
  label,
  accessibilityLabel,
  testID,
}: Props) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      testID={testID}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.progressTrack}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors[color]}
          strokeWidth={stroke}
          strokeLinecap={cap}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {label != null ? (
        <View style={styles.centre}>
          {typeof label === 'string' ? (
            <Text variant="bodyStrong">{label}</Text>
          ) : (
            label
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
