import React, { type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { featureFlags } from '@config/featureFlags';
import { selectThemePreference, type ThemePreference } from '@features/profile';
import { useAppSelector } from '@store';
import { ThemeContext, themes, type ColorScheme } from '@theme';

export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
  darkModeEnabled: boolean,
): ColorScheme {
  if (!darkModeEnabled) return 'light';
  if (preference === 'system') return system === 'dark' ? 'dark' : 'light';
  return preference;
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const preference = useAppSelector(selectThemePreference);
  const scheme = resolveScheme(preference, system, featureFlags.darkMode);
  return (
    <ThemeContext.Provider value={themes[scheme]}>
      {children}
    </ThemeContext.Provider>
  );
}
