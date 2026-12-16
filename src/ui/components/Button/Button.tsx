import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { makeStyles, sizes, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

/** primary: orange fill · secondary: purple fill · outline: grey border · primaryOutline: orange border + text */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'outline'
  | 'primaryOutline'
  | 'primarySoftOutline'
  | 'dangerOutline';
/** sm 32 · action 36 (card actions: Download / Open link) · md 44 */
export type ButtonSize = 'sm' | 'action' | 'md';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** leading icon */
  icon?: LucideIcon;
  /** fill the icon shape too (solid ▶ on Resume) */
  iconFilled?: boolean;
  /** icon size; prototype: 16 on md, 14 on sm */
  iconSize?: number;
  /** trailing icon ("Continue Learning ›") */
  trailingIcon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

const TEXT_COLOR: Record<ButtonVariant, ColorToken> = {
  primary: 'onPrimary',
  secondary: 'onSecondary',
  danger: 'onPrimary',
  outline: 'textPrimary',
  primaryOutline: 'primary',
  primarySoftOutline: 'primary',
  dangerOutline: 'danger',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  iconSize,
  icon: Icon,
  iconFilled,
  trailingIcon: TrailingIcon,
  loading,
  disabled,
  style,
  accessibilityLabel,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const fg = colors[TEXT_COLOR[variant]];
  return (
    <Touchable
      onPress={onPress}
      disabled={inactive}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[
        styles.base,
        styles[size],
        styles[variant],
        inactive && styles.disabled,
        style,
      ]}
      pressedStyle={variant === 'primary' ? styles.primaryPressed : undefined}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {Icon && (
            <Icon
              size={iconSize ?? (size === 'sm' ? 14 : 16)}
              color={fg}
              fill={iconFilled ? fg : 'none'}
              strokeWidth={2.2}
            />
          )}
          <Text
            variant={size === 'sm' ? 'label' : 'button'}
            color={TEXT_COLOR[variant]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {TrailingIcon && (
            <TrailingIcon
              size={iconSize ?? (size === 'sm' ? 14 : 16)}
              color={fg}
              strokeWidth={2.4}
            />
          )}
        </>
      )}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8, // prototype .btn gap
  },
  // prototype .btn.sm: 32 tall, 14 side padding, r8, 13/600
  sm: {
    height: sizes.buttonSm,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  action: {
    height: 36,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radii.md - 2,
    alignSelf: 'flex-start',
  },
  // prototype .btn: 40 tall, 18 side padding, r10, 14/600
  md: {
    height: sizes.buttonMd,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  primary: { backgroundColor: t.colors.primary },
  primaryPressed: { backgroundColor: t.colors.primaryPressed },
  secondary: { backgroundColor: t.colors.secondary },
  danger: { backgroundColor: t.colors.danger },
  // prototype .btn.g: white, #D1D5DC border, ink text
  outline: {
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  primaryOutline: {
    borderWidth: 1,
    borderColor: t.colors.primary,
    backgroundColor: t.colors.surface,
  },
  /** light peach border: Notes / PPT / Previous */
  primarySoftOutline: {
    borderWidth: 1,
    borderColor: t.colors.primaryBorder,
    backgroundColor: t.colors.surface,
  },
  /** white, grey border, red text: "Back to IST LMS" */
  dangerOutline: {
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  disabled: { opacity: 0.5 },
}));
