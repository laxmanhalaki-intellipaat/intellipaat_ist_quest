import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, sizes, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';

export type ChipTone =
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'pink';

const TONES: Record<ChipTone, { bg: ColorToken; fg: ColorToken }> = {
  success: { bg: 'successSoft', fg: 'successText' },
  info: { bg: 'infoSoft', fg: 'infoText' },
  warning: { bg: 'warningSoft', fg: 'warningText' },
  danger: { bg: 'dangerSoft', fg: 'dangerText' },
  primary: { bg: 'primarySoft', fg: 'primaryText' },
  secondary: { bg: 'secondarySoft', fg: 'secondary' },
  neutral: { bg: 'surfaceMuted', fg: 'textBody' }, // prototype .tag: #364153 on #F3F4F6
  pink: { bg: 'pinkSoft', fg: 'pink' },
};

type Props = {
  label: string;
  tone?: ChipTone;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Pill label: "Overall 86%" (success), "Semester 3" (secondary + icon). */
export function Chip({
  label,
  tone = 'neutral',
  icon: Icon,
  size = 'sm',
  style,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <View
      style={[
        styles.chip,
        size === 'md' ? styles.md : styles.sm,
        { backgroundColor: colors[bg] },
        style,
      ]}
      testID={testID}
    >
      {Icon && (
        <Icon
          size={size === 'md' ? 15 : 12}
          color={colors[fg]}
          strokeWidth={2}
        />
      )}
      <Text variant="chip" color={fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: t.space.xs + 2,
    borderRadius: t.radii.pill,
  },
  // prototype .tag: 22 tall, 9 side padding, 5 gap
  sm: { height: sizes.chipSm, paddingHorizontal: 9, gap: 5 },
  md: { height: sizes.chipMd, paddingHorizontal: t.space.md },
}));
