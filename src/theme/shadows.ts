import type { ViewStyle } from 'react-native';

/**
 * CSS-style box shadows (React Native ≥ 0.76, New Architecture): a real blur on
 * BOTH platforms. The old shadowColor/shadowRadius + Android `elevation` combo
 * draws a hard grey edge on Android and is clipped by overflow:hidden on iOS.
 */
export const shadows = {
  none: {},
  /** Section cards: soft 2-layer shadow, reads almost flat (as in the designs) */
  card: {
    boxShadow: '0px 3px 15px rgba(84, 48, 255, 0.10)', // prototype computed --sh
  },
  /** Toasts, white × above sheets, play badges */
  raised: {
    boxShadow:
      '0px 2px 4px rgba(17, 24, 39, 0.06), 0px 8px 24px rgba(17, 24, 39, 0.14)',
  },
  /** Orange FAB: warm, diffused */
  floating: {
    boxShadow:
      '0px 4px 8px rgba(221, 103, 42, 0.18), 0px 10px 24px rgba(221, 103, 42, 0.28)',
  },
} as const satisfies Record<string, ViewStyle>;
