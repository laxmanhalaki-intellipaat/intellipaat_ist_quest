import { Platform, Settings } from 'react-native';

type DevScrollProps = { contentOffset?: { x: number; y: number } };

/**
 * Dev builds on iOS only: launch with `-devScrollY 900` (see linking.ts
 * `-devUrl`) and every screen that spreads these props onto its main
 * ScrollView / FlatList opens already scrolled, so screenshot scripts can see
 * below the fold on a headless simulator. Returns {} in release builds.
 */
export function useDevScroll(): DevScrollProps {
  if (!__DEV__ || Platform.OS !== 'ios') return {};
  let y = 0;
  try {
    y = Number(Settings.get('devScrollY'));
  } catch {
    return {}; // no SettingsManager (Jest)
  }
  return y > 0 ? { contentOffset: { x: 0, y } } : {};
}
