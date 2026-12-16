import React from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Chip, Text, Touchable } from '@ui';

type Props = {
  icon: LucideIcon;
  title: string;
  /** red pill before the chevron: "₹12,000 due" */
  badge?: string;
  divider?: boolean;
  onPress: () => void;
  testID?: string;
};

/** [icon tile]  Title ……… (badge) › — a row in an Account list card. */
export function MenuRow({
  icon: Icon,
  title,
  badge,
  divider,
  onPress,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {divider ? <View style={styles.divider} /> : null}
      <Touchable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[title, badge].filter(Boolean).join(', ')}
        style={styles.row}
        testID={testID}
      >
        <View style={styles.tile}>
          <Icon size={20} color={colors.textBody} strokeWidth={1.75} />
        </View>
        <Text variant="cardTitle" style={styles.flex} numberOfLines={1}>
          {title}
        </Text>
        {badge ? <Chip label={badge} tone="danger" size="md" /> : null}
        <ChevronRight size={20} color={colors.textPrimary} />
      </Touchable>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: { paddingHorizontal: t.layout.cardPaddingX },
  // the divider starts at the card padding, like the design
  divider: { height: 1, backgroundColor: t.colors.divider },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.lg,
    minHeight: 70,
    paddingVertical: t.space.md,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  flex: { flex: 1 },
}));
