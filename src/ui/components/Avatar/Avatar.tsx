import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { sizes, useTheme } from '@theme';
import { initials as toInitials } from '@utils/string';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  name?: string;
  initials?: string;
  size?: number;
  /** two-stop gradient override (default: purple avatar gradient) */
  gradient?: readonly [string, string];
  /** profile photo; initials show until it loads, and if it fails */
  imageUrl?: string | null;
  onPress?: () => void;
  testID?: string;
};

/** Gradient circle with initials ("AS"). */
export function Avatar({
  name = '',
  initials,
  size = sizes.avatarMd,
  gradient,
  imageUrl,
  onPress,
  testID,
}: Props) {
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [imageUrl]);
  const label = initials ?? toInitials(name);
  const box = useMemo(
    () => ({ width: size, height: size, borderRadius: size / 2 }),
    [size],
  );
  const textScale = useMemo(() => {
    const fontSize = Math.round(size * 0.42);
    // the 'avatar' variant's lineHeight is for 36pt; scale it or big initials get clipped
    return { fontSize, lineHeight: Math.round(fontSize * 1.25) };
  }, [size]);

  const circle = (
    <View style={[styles.circle, box]} testID={testID}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="avatarGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={gradient?.[0] ?? colors.avatarFrom} />
            <Stop offset="1" stopColor={gradient?.[1] ?? colors.avatarTo} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2}
          fill="url(#avatarGradient)"
        />
      </Svg>
      <Text variant="avatar" color="onSecondary" style={textScale}>
        {label}
      </Text>
      {imageUrl && !imageFailed ? (
        <Image
          source={{ uri: imageUrl }}
          style={[StyleSheet.absoluteFill, box]}
          onError={() => setImageFailed(true)}
          accessibilityIgnoresInvertColors
          testID={testID ? `${testID}.image` : undefined}
        />
      ) : null}
    </View>
  );

  if (!onPress) return circle;
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={name ? `${name}, open profile` : 'Open profile'}
    >
      {circle}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
