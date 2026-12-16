import React, { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme, type ColorToken } from '@theme';

type Props = { color?: ColorToken; style?: StyleProp<ViewStyle> };

/**
 * 1-pt dashed rule. RN's borderStyle 'dashed' needs all four borders on iOS,
 * so draw it with SVG sized from layout (percent widths are unreliable on Fabric).
 */
export function DashedDivider({ color = 'borderStrong', style }: Props) {
  const { colors } = useTheme();
  const [w, setW] = useState(0);
  return (
    <View
      style={[styles.rule, style]}
      onLayout={e => setW(e.nativeEvent.layout.width)}
      importantForAccessibility="no"
    >
      {w ? (
        <Svg width={w} height={1}>
          <Line
            x1={0}
            y1={0.5}
            x2={w}
            y2={0.5}
            stroke={colors[color]}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ rule: { height: 1 } });
