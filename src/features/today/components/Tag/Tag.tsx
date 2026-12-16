import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '@ui';

/** `.tag` tones used on Today: plain grey · or(ange) · gr(een). */
export type TagTone = 'plain' | 'or' | 'gr';

const TONES: Record<TagTone, { bg: ColorToken; fg: ColorToken }> = {
  plain: { bg: 'surfaceMuted', fg: 'textBody' },
  or: { bg: 'warningSoft', fg: 'primary' },
  gr: { bg: 'successSoft', fg: 'success' },
};

type Props = { label: string; tone?: TagTone; testID?: string };

/** Prototype `.tag`: 22 high pill, 9 side padding, 11.5 / 600. */
export function Tag({ label, tone = 'plain', testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <View style={[styles.tag, { backgroundColor: colors[bg] }]} testID={testID}>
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
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
  },
}));
