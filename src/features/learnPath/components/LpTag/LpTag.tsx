import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '@ui';

/** `.tag` tones: or · pu · gr · rd · plain grey. */
export type LpTagTone = 'or' | 'pu' | 'gr' | 'rd' | 'plain';

const TONES: Record<LpTagTone, { bg: ColorToken; fg: ColorToken }> = {
  or: { bg: 'warningSoft', fg: 'primary' },
  pu: { bg: 'secondarySoft', fg: 'secondary' },
  gr: { bg: 'successSoft', fg: 'success' },
  rd: { bg: 'dangerSoft', fg: 'danger' },
  plain: { bg: 'surfaceMuted', fg: 'textBody' },
};

type Props = {
  label: string;
  tone?: LpTagTone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Prototype `.tag`: small rounded pill with an optional icon. */
export function LpTag({
  label,
  tone = 'plain',
  icon: Icon,
  style,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <View
      style={[styles.tag, { backgroundColor: colors[bg] }, style]}
      testID={testID}
    >
      {Icon ? <Icon size={13} color={colors[fg]} strokeWidth={2} /> : null}
      <Text variant="chip" color={fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
  },
}));
