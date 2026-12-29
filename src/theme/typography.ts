import { Platform, type TextStyle } from 'react-native';

/**
 * Brand font. Files go in src/assets/fonts, named by PostScript name
 * (e.g. BrandFont-Regular.ttf) so the same name works on iOS and Android.
 * Then run `yarn fonts:link` and `yarn pods`, and rebuild the app.
 * Until BRAND_FONT is set, the system font is used.
 */
const BRAND_FONT: string | null = 'Roboto'; // licence: docs/licenses/OFL-Roboto.txt

const family = (suffix: string) =>
  BRAND_FONT ? `${BRAND_FONT}-${suffix}` : undefined;

export const fontFamilies: Record<
  'regular' | 'medium' | 'semibold' | 'bold',
  string | undefined
> = {
  regular: family('Regular'),
  medium: family('Medium'),
  semibold: family('SemiBold'),
  bold: family('Bold'),
};

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const satisfies Record<string, TextStyle['fontWeight']>;

/**
 * With a brand font each weight is its own file (Roboto-SemiBold…), so we set
 * only fontFamily — adding fontWeight too makes Android fake-bold it again.
 */
const font = (weight: keyof typeof fontWeights): TextStyle =>
  fontFamilies[weight]
    ? { fontFamily: fontFamilies[weight] }
    : { fontWeight: fontWeights[weight] };

/** System monospace (no mono brand font bundled yet). */
export const monoFamily = Platform.select({
  ios: 'Menlo',
  default: 'monospace',
});

/**
 * Sizes in pt from the IST Quest Figma (Dec 2026). Every text style in the app
 * comes from here — features must not set fontSize / lineHeight / fontWeight.
 *   From the design (Today screen):
 *     display   24/30   600  page greeting / page title ("Hi Aarav 👋")
 *     headline  18/23.4 600  card + section titles ("Your plan for today")
 *     title     = headline
 *     cardTitle 14/16.8 600  item titles ("Keep your streak going")
 *     subtitle  = cardTitle
 *     body      13/18.9 400  descriptions ("Solve 1 problem in today's daily quest…")
 *   Inferred until the design gives them (same steps as the prototype):
 *     bodyLarge 14/20 400 · bodyStrong 13 600 · label/caption 12/16.8 ·
 *     chip 11/14 600 · tab 13 600 · button 14/16.8 600
 */
export const typography = {
  /** "Welcome User 👋", tab screen titles */
  display: { fontSize: 24, lineHeight: 30, ...font('semibold') },
  /** Sentence to read aloud on a practice card */
  prompt: { fontSize: 24, lineHeight: 34, ...font('medium') },
  /** Same sentence in the feedback word-level view */
  promptSm: { fontSize: 20, lineHeight: 30, ...font('medium') },
  /** Attempt score "84" / 100 */
  score: {
    fontSize: 48,
    lineHeight: 52,
    ...font('bold'),
    fontVariant: ['tabular-nums'],
  },
  /** Large countdown / hero number (contest clock 1:42:18) */
  countdown: {
    fontSize: 30,
    lineHeight: 34,
    ...font('bold'),
    fontVariant: ['tabular-nums'],
  },
  /** Big stat numbers: Practice "72" / 100, "+11" points */
  stat: {
    fontSize: 24,
    lineHeight: 28,
    ...font('bold'),
    fontVariant: ['tabular-nums'],
  },
  /** Side-by-side result tiles: "640", "Top 5%" */
  statSm: {
    fontSize: 22,
    lineHeight: 26,
    ...font('bold'),
    fontVariant: ['tabular-nums'],
  },
  /** Sheet titles: "How to use the LMS" */
  headline: { fontSize: 18, lineHeight: 23.4, ...font('semibold') },
  /** Accordion / list-card titles: "IST Intellipaat – B.Tech AI ML (2026 – 2030)" */
  cardTitle: { fontSize: 14, lineHeight: 16.8, ...font('semibold') },
  /** Initials tiles: "DS", "WD" */
  initials: { fontSize: 13, lineHeight: 16, ...font('bold') },
  /** Card titles: "Today's Timetable", "Attendance", "Marks" */
  title: { fontSize: 18, lineHeight: 23.4, ...font('semibold') },
  /** Event titles, slot subject names */
  subtitle: { fontSize: 14, lineHeight: 16.8, ...font('semibold') },
  /** Toast message, table rows ("Data Structures") */
  bodyLarge: { fontSize: 14, lineHeight: 20, ...font('regular') },
  /** "Today", "Data Structures · 4:00 PM" */
  label: { fontSize: 12, lineHeight: 16.8, ...font('semibold') },
  /** Chips: "Overall 86%", "Semester 3" */
  chip: { fontSize: 11, lineHeight: 14, ...font('semibold') },
  /** Table rows, list text */
  body: { fontSize: 13, lineHeight: 18.9, ...font('regular') },
  bodyStrong: { fontSize: 13, lineHeight: 18.9, ...font('semibold') },
  /** "What's happening on campus", event time */
  caption: { fontSize: 12, lineHeight: 16.8, ...font('regular') },
  /** "In 1 wk", "Overall 86%" */
  captionStrong: { fontSize: 12, lineHeight: 16.8, ...font('semibold') },
  /** Underline tabs: "Lessons", "Live Courses" */
  tab: { fontSize: 13, lineHeight: 16.8, ...font('semibold') },
  tabActive: { fontSize: 13, lineHeight: 16.8, ...font('semibold') },
  /** Tab bar labels */
  tabLabel: { fontSize: 12, lineHeight: 16, ...font('medium') },
  tabLabelActive: { fontSize: 12, lineHeight: 16, ...font('semibold') },
  /** "SUBJECTS", "LIVE CLASS TODAY", "UNIT 1", date-badge month */
  overline: {
    fontSize: 11,
    lineHeight: 14,
    ...font('semibold'),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  /** Buttons and links: "Click here", "View all ›" */
  button: { fontSize: 14, lineHeight: 16.8, ...font('semibold') },
  /** Scores "45/50" — tabular digits keep columns aligned */
  numeric: {
    fontSize: 13,
    lineHeight: 20,
    ...font('regular'),
    fontVariant: ['tabular-nums'],
  },
  /** Date-badge day number "7" */
  dateNumber: {
    fontSize: 18,
    lineHeight: 22,
    ...font('bold'),
    fontVariant: ['tabular-nums'],
  },
  /** Date-badge month band "OCT" and weekday "WED" */
  dateLabel: {
    fontSize: 10,
    lineHeight: 12,
    ...font('semibold'),
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  /** Avatar initials */
  avatar: { fontSize: 13, lineHeight: 16, ...font('semibold') },
  /** Code editor, example pill, output console */
  code: { fontSize: 15, lineHeight: 22, fontFamily: monoFamily },
  codeSmall: { fontSize: 14, lineHeight: 20, fontFamily: monoFamily },
  /** Badge count */
  badge: { fontSize: 10, lineHeight: 12, ...font('bold') },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
