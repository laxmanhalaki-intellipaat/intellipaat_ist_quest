import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { makeStyles, useTheme } from '@theme';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  icon: LucideIcon;
  /** primary: orange with white icon · surface: white with orange icon (close state) */
  variant?: 'primary' | 'surface';
  accessibilityLabel: string;
  onPress?: () => void;
  testID?: string;
};

/** Round orange floating action button ("?" help). Position it via Screen's `overlay`. */
export function Fab({
  icon: Icon,
  variant = 'primary',
  accessibilityLabel,
  onPress,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.fab, variant === 'surface' && styles.surface]}
      pressedStyle={variant === 'primary' ? styles.pressed : undefined}
      testID={testID}
    >
      <Icon
        size={26}
        color={variant === 'primary' ? colors.onPrimary : colors.primary}
        strokeWidth={2}
      />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  fab: {
    width: t.layout.fabSize,
    height: t.layout.fabSize,
    borderRadius: t.layout.fabSize / 2,
    backgroundColor: t.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...t.shadows.floating,
  },
  pressed: { backgroundColor: t.colors.primaryPressed },
  surface: { backgroundColor: t.colors.surface, ...t.shadows.raised },
}));
