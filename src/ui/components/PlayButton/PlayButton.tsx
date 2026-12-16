import React, { useMemo } from 'react';
import { Play } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  size?: number;
  /** omit to render a purely decorative badge (e.g. on a tappable thumbnail) */
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

/** White circle with an orange play triangle. */
export function PlayButton({
  size = 42,
  onPress,
  accessibilityLabel = 'Play video',
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const circle = useMemo(
    () => ({ width: size, height: size, borderRadius: size / 2 }),
    [size],
  );
  const icon = Math.round(size * 0.4);
  const glyph = (
    <Play
      size={icon}
      color={colors.primary}
      fill={colors.primary}
      style={styles.glyph}
    />
  );

  if (!onPress) {
    return (
      <View
        style={[styles.circle, circle]}
        pointerEvents="none"
        testID={testID}
      >
        {glyph}
      </View>
    );
  }
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.circle, circle]}
      testID={testID}
    >
      {glyph}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  // stays white in dark mode too: it sits on coloured / dark media
  circle: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...t.shadows.raised,
  },
  glyph: { marginLeft: 2 }, // optical centring of the triangle
}));
