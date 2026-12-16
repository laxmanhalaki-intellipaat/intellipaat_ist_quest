import React, { useMemo } from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { TILE_TONES, type TileTone } from '../InitialsTile';

const SOFT = {
  primary: 'primarySoft',
  secondary: 'secondarySoft',
  info: 'infoSoft',
  success: 'successSoft',
  warning: 'warningSoft',
  danger: 'dangerSoft',
} as const;
const FG = {
  primary: 'primary',
  secondary: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warningText',
  danger: 'danger',
} as const;

/** Stable tone per person / id. */
export function toneForKey(key: string): TileTone {
  let hash = 0;
  for (let i = 0; i < key.length; i++)
    hash = (hash * 31 + key.charCodeAt(i)) % 1_000_003;
  return TILE_TONES[hash % TILE_TONES.length];
}

type Props = {
  initials: string;
  /** tint; defaults to a stable tone derived from `toneKey` / initials */
  tone?: TileTone;
  toneKey?: string;
  size?: number;
  /** solid orange (the signed-in student) */
  filled?: boolean;
  /** coloured ring (podium) */
  ringColor?: string;
  testID?: string;
};

/** Round initials avatar: soft tint + coloured letters, optional ring or solid fill. */
export function InitialsAvatar({
  initials,
  tone,
  toneKey,
  size = 36,
  filled,
  ringColor,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = tone ?? toneForKey(toneKey ?? initials);
  const box = useMemo(
    () => ({
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: filled ? colors.primary : colors[SOFT[t]],
      ...(ringColor ? { borderWidth: 2.5, borderColor: ringColor } : null),
    }),
    [size, filled, colors, t, ringColor],
  );
  // lineHeight grows with fontSize, or big avatars clip the top of the letters
  const text = useMemo(() => {
    const fontSize = Math.round(size * 0.36);
    return { fontSize, lineHeight: Math.round(fontSize * 1.25) };
  }, [size]);
  return (
    <View
      style={[styles.circle, box]}
      testID={testID}
      importantForAccessibility="no"
    >
      <Text
        variant="initials"
        color={filled ? 'onPrimary' : FG[t]}
        style={text}
      >
        {initials}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  circle: { alignItems: 'center', justifyContent: 'center' },
}));
