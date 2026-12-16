import React, { useCallback, useId, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type Props = {
  /** [from, to] — top-left → bottom-right */
  colors: readonly [string, string];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
};

/**
 * View with a diagonal two-stop gradient background (thumbnails, banners, podium).
 *
 * The SVG is sized in exact pixels from onLayout: with the New Architecture a
 * percentage-sized react-native-svg canvas keeps its first measured size and does
 * not follow the view when it grows — the gradient stopped short of the card edges.
 * The view also gets the start colour as a solid base, so it is never unfilled.
 */
export function Gradient({
  colors: [from, to],
  style,
  children,
  testID,
}: Props) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize(prev => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
  }, []);

  return (
    <View
      style={[styles.box, { backgroundColor: from }, style]}
      onLayout={onLayout}
      testID={testID}
    >
      {size ? (
        <Svg
          style={StyleSheet.absoluteFill}
          width={size.w}
          height={size.h}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect
            x={0}
            y={0}
            width={size.w}
            height={size.h}
            fill={`url(#${id})`}
          />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } });
