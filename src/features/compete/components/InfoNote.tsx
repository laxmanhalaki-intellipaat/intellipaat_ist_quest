import React from 'react';
import { Info, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '@ui';

type Props = {
  text: string;
  tone?: 'info' | 'success' | 'warning';
  icon?: LucideIcon;
  testID?: string;
};

/** Tinted one-paragraph tip ("Each problem takes a limited number of teams…"). */
export function InfoNote({
  text,
  tone = 'info',
  icon: Icon = Info,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const bg =
    tone === 'success'
      ? colors.successSoft
      : tone === 'warning'
      ? colors.warningSoft
      : colors.secondarySoft;
  const fg =
    tone === 'success'
      ? 'successText'
      : tone === 'warning'
      ? 'warningText'
      : 'textBody';
  const iconColor =
    tone === 'success'
      ? colors.success
      : tone === 'warning'
      ? colors.warningText
      : colors.secondary;
  return (
    <View style={[styles.box, { backgroundColor: bg }]} testID={testID}>
      <Icon size={16} color={iconColor} />
      <Text variant="body" color={fg} style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    flexDirection: 'row',
    gap: t.space.sm,
    padding: t.space.md,
    borderRadius: t.radii.md,
    alignItems: 'flex-start',
  },
  text: { flex: 1 },
}));
