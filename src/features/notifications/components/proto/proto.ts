import { StyleSheet } from 'react-native';
import { layout, radii, typography } from '@theme';

/**
 * Prototype palette (light only: the prototype forces light mode), short names
 * for the prototype classes (.or, .pu, .mut…). Values equal the light theme
 * tokens (background, surface, textPrimary…); lint forbids importing
 * lightColors here, and these screens are not dark-mode aware yet.
 */
export const P = {
  bg: '#F6FAFE',
  card: '#FFFFFF',
  soft: '#F3F5F9',
  ink: '#101828',
  ink2: '#364153',
  mut: '#4A5565',
  muted: '#99A1AF',
  line: '#E5E7EB',
  line2: '#F0F1F4',
  heading: '#000000', // prototype h1–h3 are pure black
  or: '#DD672A',
  or2: '#FDF7F4',
  pu: '#6C61C9',
  pu2: '#F5F3FF',
  gr: '#16A34A',
  gr2: '#F0FDF4',
  rd: '#DC2626',
  rd2: '#FEF2F2',
  am: '#B45309',
  am2: '#FFF5E1',
  track: '#EEF0F4', // prototype .bar track
  tagDefault: '#F3F4F6', // prototype .tag
  chipOnBorder: '#F6C7AC',
  btnGhostBorder: '#D1D5DC',
  footer: '#FCFCFD',
} as const;

export type ProtoTone = 'or' | 'pu' | 'gr' | 'rd' | 'am';

/**
 * Text by role, straight from the theme type scale (no local sizes):
 * h1 page title, h2 section title, h3 card title, itemTitle list-item title,
 * sm description, xs meta, xsStrong meta label.
 */
export const T = StyleSheet.create({
  h1: { ...typography.display, color: P.heading },
  h2: { ...typography.headline, color: P.heading },
  h3: { ...typography.title, color: P.heading },
  itemTitle: { ...typography.cardTitle, color: P.ink },
  sm: { ...typography.body, color: P.ink },
  smStrong: { ...typography.bodyStrong, color: P.ink },
  xs: { ...typography.caption, color: P.ink },
  xsStrong: { ...typography.captionStrong, color: P.ink },
  mut: { color: P.mut },
  ink2: { color: P.ink2 },
  ink: { color: P.ink },
});

export const S = StyleSheet.create({
  /** .card */
  card: {
    backgroundColor: P.card,
    borderRadius: radii.lg,
    boxShadow: '0px 3px 15px rgba(84, 48, 255, 0.10)',
  },
  /** .pad: the shared card padding (16 vertical, 12 horizontal) */
  pad: {
    paddingVertical: layout.cardPaddingY,
    paddingHorizontal: layout.cardPaddingX,
  },
  /** .sec: title row above a card's content */
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  /** .lrow inside .list */
  lrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  listDivider: { borderTopWidth: 1, borderTopColor: P.line },
});
