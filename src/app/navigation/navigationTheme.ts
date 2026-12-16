import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { fontFamilies, fontWeights, type AppTheme } from '@theme';

const f = (weight: keyof typeof fontFamilies) =>
  fontFamilies[weight]
    ? { fontFamily: fontFamilies[weight]!, fontWeight: 'normal' as const }
    : { fontFamily: 'System', fontWeight: fontWeights[weight] };

const fonts: Theme['fonts'] = {
  regular: f('regular'),
  medium: f('medium'),
  bold: f('semibold'),
  heavy: f('bold'),
};

const cache = new WeakMap<AppTheme, Theme>();

/** Brand colours + Roboto for tab labels, headers and other navigation chrome. */
export function getNavigationTheme(theme: AppTheme): Theme {
  let nav = cache.get(theme);
  if (!nav) {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    const c = theme.colors;
    nav = {
      ...base,
      dark: theme.isDark,
      colors: {
        ...base.colors,
        primary: c.primary,
        background: c.background,
        card: c.surface,
        text: c.textPrimary,
        border: c.border,
        notification: c.badge,
      },
      fonts,
    };
    cache.set(theme, nav);
  }
  return nav;
}
