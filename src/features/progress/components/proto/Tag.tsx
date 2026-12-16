import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '@ui';

/** `.tag` tones: or · pu · gr · rd · am · plain grey. */
export type TagTone = 'or' | 'pu' | 'gr' | 'rd' | 'am' | 'plain';

const TONES: Record<TagTone, { bg: ColorToken; fg: ColorToken }> = {
  or: { bg: 'warningSoft', fg: 'primary' },
  pu: { bg: 'secondarySoft', fg: 'secondary' },
  gr: { bg: 'successSoft', fg: 'success' },
  rd: { bg: 'dangerSoft', fg: 'danger' },
  am: { bg: 'warningSoft', fg: 'warningText' },
  plain: { bg: 'surfaceMuted', fg: 'textBody' },
};

type Props = {
  label: string;
  tone?: TagTone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Prototype `.tag`: 22 high pill, 11.5 / 600, optional 12–13 pt leading icon. */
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
      {Icon ? <Icon size={12} color={colors[fg]} strokeWidth={2.4} /> : null}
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
