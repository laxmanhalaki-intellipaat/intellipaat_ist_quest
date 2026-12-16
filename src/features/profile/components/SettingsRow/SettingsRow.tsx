import React from 'react';
import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Chip, Text, Touchable } from '@ui';

type Props = {
  title: string;
  subtitle: string;
  /** red pill before the chevron: "1 due" */
  badge?: string;
  divider?: boolean;
  onPress: () => void;
  testID?: string;
};

/** Title / subtitle ……… (badge) › — a row in the Account list card. */
export function SettingsRow({
  title,
  subtitle,
  badge,
  divider,
  onPress,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, badge].filter(Boolean).join(', ')}
      style={[styles.row, divider && styles.divider]}
      testID={testID}
    >
      <View style={styles.flex}>
        <Text variant="cardTitle">{title}</Text>
        <Text variant="bodyLarge" color="textBody">
          {subtitle}
        </Text>
      </View>
      {badge ? (
        <Chip label={badge} tone="danger" size="md" style={styles.badge} />
      ) : null}
      <ChevronRight size={20} color={colors.textMuted} />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingVertical: t.layout.cardPaddingY,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  flex: { flex: 1, gap: 2 },
  badge: { alignSelf: 'center', marginRight: t.space.lg },
}));
