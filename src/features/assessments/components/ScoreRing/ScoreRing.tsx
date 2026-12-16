import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '@ui';

type Props = { percent: number; color: ColorToken; testID?: string };

/** `.rs-top .ring`: 84 disc filled to `percent` in `color` on white, 66 white centre with the score. */
export function ScoreRing({ percent, color, testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const size = 84;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <View
      style={styles.box}
      accessibilityRole="progressbar"
      accessibilityLabel={`Score ${p} percent`}
      accessibilityValue={{ min: 0, max: 100, now: p }}
      testID={testID}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.surface}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors[color]}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - p / 100)}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.centre}>
        <Text variant="headline">{p}%</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: { width: 84, height: 84 },
  centre: {
    position: 'absolute',
    top: 9,
    left: 9,
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
