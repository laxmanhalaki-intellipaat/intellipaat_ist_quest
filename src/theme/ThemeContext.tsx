import { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';
import { lightTheme, type AppTheme } from './themes';

/** Defaults to light so components and tests work without a provider. */
export const ThemeContext = createContext<AppTheme>(lightTheme);

export const useTheme = () => useContext(ThemeContext);

/**
 * Theme-aware StyleSheet. Styles are created once per theme and cached.
 *
 *   const useStyles = makeStyles(t => ({ card: { backgroundColor: t.colors.surface } }));
 *   function Card() { const styles = useStyles(); … }
 */
type StylesInput = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<T extends StylesInput>(
  factory: (theme: AppTheme) => T,
) {
  const cache = new WeakMap<AppTheme, Readonly<T>>();
  return function useStyles(): Readonly<T> {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme, styles);
    }
    return styles;
  };
}
