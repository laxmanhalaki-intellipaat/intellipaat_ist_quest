import React, { useMemo } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { makeStyles, sizes, useTheme } from '@theme';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  icon: LucideIcon;
  /** Required: icon-only buttons need a spoken label. */
  accessibilityLabel: string;
  onPress?: () => void;
  disabled?: boolean;
  /** 30 (timetable ‹ ›) by default; 36 for screen header buttons */
  size?: number;
  /** primary: orange border + icon (coding step back button) */
  tone?: 'default' | 'primary';
  testID?: string;
};

/** Square outlined icon button (timetable ‹ ›, header back / support). */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  disabled,
  size = sizes.iconButton,
  tone = 'default',
  testID,
}: Props) {
  const styles = useStyles();
  const { colors, radii } = useTheme();
  const box = useMemo(
    () => ({
      width: size,
      height: size,
      borderRadius: size >= 36 ? radii.md - 2 : radii.sm,
    }),
    [size, radii],
  );
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.button,
        box,
        tone === 'primary' && styles.primary,
        disabled && styles.disabled,
      ]}
      testID={testID}
    >
      <Icon
        size={size >= 36 ? 20 : 16}
        color={tone === 'primary' ? colors.primary : colors.textPrimary}
        strokeWidth={2.2}
      />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  button: {
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { borderColor: t.colors.primary },
  disabled: { opacity: 0.4 },
}));
