import React from 'react';
import { View } from 'react-native';
import { makeStyles, sizes, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';

export type TileTone =
  | 'primary'
  | 'secondary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

const TONES: Record<TileTone, { bg: ColorToken; fg: ColorToken }> = {
  primary: { bg: 'primarySoft', fg: 'primary' },
  secondary: { bg: 'secondarySoft', fg: 'secondary' },
  info: { bg: 'infoSoft', fg: 'info' },
  success: { bg: 'successSoft', fg: 'success' },
  warning: { bg: 'warningSoft', fg: 'warningText' },
  danger: { bg: 'dangerSoft', fg: 'danger' },
};

export const TILE_TONES = Object.keys(TONES) as TileTone[];

type Props = { label: string; tone?: TileTone; testID?: string };

/** Tinted square with subject initials: DS / WD / DA / CN / DB. */
export function InitialsTile({ label, tone = 'primary', testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <View
      style={[styles.tile, { backgroundColor: colors[bg] }]}
      testID={testID}
      importantForAccessibility="no"
    >
      <Text variant="initials" color={fg}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  tile: {
    width: sizes.initialsTile,
    height: sizes.initialsTile,
    borderRadius: t.radii.md - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
