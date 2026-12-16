import type { ViewStyle } from 'react-native';
import { darkColors, gradients, lightColors, type ColorTokens } from './colors';
import { motion } from './motion';
import { radii } from './radii';
import { shadows } from './shadows';
import { layout, sizes, space, spacing } from './spacing';
import { typography } from './typography';

export type ColorScheme = 'light' | 'dark';

export type AppTheme = {
  scheme: ColorScheme;
  isDark: boolean;
  colors: ColorTokens;
  gradients: typeof gradients;
  /** Shadows barely show on dark surfaces — dark cards use a border instead. */
  shadows: Record<keyof typeof shadows, ViewStyle>;
  typography: typeof typography;
  space: typeof space;
  spacing: typeof spacing;
  layout: typeof layout;
  sizes: typeof sizes;
  radii: typeof radii;
  motion: typeof motion;
};

const base = {
  typography,
  space,
  spacing,
  layout,
  sizes,
  radii,
  motion,
  gradients,
};

export const lightTheme: AppTheme = {
  ...base,
  scheme: 'light',
  isDark: false,
  colors: lightColors,
  shadows,
};

export const darkTheme: AppTheme = {
  ...base,
  scheme: 'dark',
  isDark: true,
  colors: darkColors,
  shadows: { ...shadows, card: shadows.none },
};

export const themes: Record<ColorScheme, AppTheme> = {
  light: lightTheme,
  dark: darkTheme,
};
