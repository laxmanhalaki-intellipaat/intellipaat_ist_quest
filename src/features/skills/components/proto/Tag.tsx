import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '@ui';

/** `.tag` tones: or · pu · gr · plain grey. */
export type TagTone = 'or' | 'pu' | 'gr' | 'plain';

const TONES: Record<TagTone, { bg: ColorToken; fg: ColorToken }> = {
  or: { bg: 'warningSoft', fg: 'primary' },
  pu: { bg: 'secondarySoft', fg: 'secondary' },
  gr: { bg: 'successSoft', fg: 'success' },
  plain: { bg: 'surfaceMuted', fg: 'textBody' },
};

type Props = {
  label: string;
  tone?: TagTone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Prototype `.tag`: 22 high pill, 9 side padding, 5 icon gap, 11.5 / 600. */
export function Tag({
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
