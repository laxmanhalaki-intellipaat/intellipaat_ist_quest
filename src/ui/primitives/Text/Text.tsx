import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import {
  typography,
  useTheme,
  type ColorToken,
  type TypographyVariant,
} from '@theme';

export type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
};

export function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  style,
  ...rest
}: TextProps) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[
        typography[variant],
        { color: colors[color] },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}
