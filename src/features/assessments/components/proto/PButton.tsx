import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text, Touchable } from '@ui';

/** `.btn.p` orange · `.btn.s` white + orange border · `.btn.g` white + grey border · `.btn.t` purple text */
export type PVariant = 'p' | 's' | 'g' | 't';

const FG: Record<PVariant, ColorToken> = {
  p: 'onPrimary',
  s: 'primary',
  g: 'textPrimary',
  t: 'secondary',
};

type Props = {
  label: string;
  onPress?: () => void;
  variant?: PVariant;
  /** `.btn.sm`: 32 high, 13 pt, radius 8 */
  small?: boolean;
  /** `.btn.w`: full width */
  wide?: boolean;
  icon?: LucideIcon;
  trailingIcon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

/** Prototype `.btn`: 40 high, radius 10, 14 / 600, 18 side padding, 8 icon gap, disabled 45 %. */
export function PButton({
  label,
  onPress,
  variant = 'g',
  small,
  wide,
  icon: Icon,
  trailingIcon: Trailing,
  disabled,
  loading,
  style,
  accessibilityLabel,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = colors[FG[variant]];
  const size = small ? 15 : 16;
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{
        disabled: !!(disabled || loading),
        busy: !!loading,
      }}
      style={[
        styles.base,
        small ? styles.sm : styles.md,
        styles[variant],
        wide && styles.wide,
        disabled && styles.disabled,
        style,
      ]}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : Icon ? (
        <Icon size={size} color={fg} />
      ) : null}
      <Text
        variant={small ? 'label' : 'button'}
        color={FG[variant]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {Trailing ? <Trailing size={size} color={fg} /> : null}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'flex-start',
  },
  md: { height: 40, paddingHorizontal: 18, borderRadius: 10 },
  sm: { height: 32, paddingHorizontal: 14, borderRadius: 8 },
  p: { backgroundColor: t.colors.primary },
  s: {
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.primary,
  },
  g: {
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
  },
  t: { backgroundColor: 'transparent', paddingHorizontal: 8 },
  wide: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
}));
