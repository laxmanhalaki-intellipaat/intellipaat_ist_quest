import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text, Touchable } from '@ui';

export type LabMenuItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  selected?: boolean;
  onPress: () => void;
};

/**
 * `.lmenu` — small dropdown card under its trigger (More options, language).
 * Render it inside a `position: relative` wrapper; `style` places it.
 */
export function LabMenu({
  items,
  style,
  testID,
}: {
  items: LabMenuItem[];
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.menu, style]} testID={testID}>
      {items.map(i => (
        <Touchable
          key={i.key}
          onPress={i.onPress}
          accessibilityRole="menuitem"
          accessibilityState={{ selected: i.selected }}
          style={[styles.item, i.selected && styles.itemOn]}
          testID={testID ? `${testID}.${i.key}` : undefined}
        >
          {i.icon ? <i.icon size={16} color={colors.textPrimary} /> : null}
          <Text style={styles.label}>{i.label}</Text>
        </Touchable>
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  menu: {
    position: 'absolute',
    zIndex: 30,
    minWidth: 200,
    padding: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    boxShadow: '0px 12px 30px -12px rgba(20, 24, 58, 0.25)',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  itemOn: { backgroundColor: t.colors.surfaceMuted },
  label: { ...t.typography.bodyLarge, color: t.colors.textPrimary },
}));
