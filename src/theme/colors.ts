/**
 * Raw colour scale. Never use palette directly in components — use `colors`
 * (semantic tokens) so a rebrand / dark mode only touches this file.
 * Brand: primary #DD672A (orange), secondary #6C61C9 (purple).
 */
export const palette = {
  // Brand orange
  orange50: '#FDF4EF', // live-class banner background
  orange100: '#FBE4D7', // active tab pill, soft chips
  orange200: '#F6C9AF', // live-class banner border
  orange300: '#F4A673', // toast action text (Undo / Retry) on dark
  orange500: '#DD672A', // PRIMARY
  orange600: '#C4571E', // pressed
  orange700: '#A9481A', // AA-safe orange text on white

  // Brand purple
  purple50: '#F1EFFB',
  purple100: '#E2DFF6',
  purple200: '#B8ACF3', // avatar gradient start
  purple300: '#A79FE8',
  purple400: '#8B7FE3', // avatar gradient end
  purple500: '#6C61C9', // SECONDARY
  purple600: '#5A4FB4', // pressed

  // Status
  green50: '#E7F8EE',
  green100: '#D3F3E0', // "Overall 86%" chip
  green500: '#22B55E',
  green600: '#16A34A', // progress ≥ 85 %
  green700: '#15803D', // AA-safe text on green100
  blue100: '#DBEAFE',
  blue500: '#3B82F6', // progress 75–84 %
  blue700: '#1D4ED8',
  amber100: '#FEF3C7',
  amber400: '#F5B83D', // progress < 75 %
  amber500: '#F59E0B',
  amber700: '#B45309',
  red50: '#FEF3F2', // confirm-dialog icon disc
  red100: '#FEE2E2',
  red500: '#E5383B', // badge
  red600: '#DC2626',
  red700: '#B91C1C',

  // Neutrals (cool grey — matches the blue-tinted page background)
  white: '#FFFFFF',
  grey25: '#F5F7FB', // page background
  grey50: '#F3F4F6', // progress track
  grey100: '#ECEEF2', // row dividers
  grey200: '#E3E6EB', // card / outline borders
  grey300: '#D1D5DB',
  grey400: '#9CA3AF', // "NA", disabled
  grey500: '#6B7280', // subtitles, inactive tab
  grey600: '#4B5563',
  grey700: '#374151', // table body text
  grey900: '#111827', // headings
  black: '#000000',

  // Dark-mode neutrals (DRAFT — pending design review)
  ink950: '#0B0F17', // dark page background
  ink900: '#151A23', // dark card surface
  ink850: '#1D2430', // dark muted surface
  ink800: '#222A36', // dark dividers
  ink750: '#262E3B', // dark toast
  ink700: '#2A3241', // dark borders, progress track
  ink600: '#384152',

  // Toast (sampled from the Toasts design)
  toastNavy: '#182538', // toast background
  toastGreen: '#64BD80', // success icon disc
  toastRed: '#CE5040', // error / offline icon disc
  toastAmber: '#EBA049', // pending icon disc
  toastSlate: '#5D6573', // neutral (deleted) icon disc
} as const;

export const lightColors = {
  // Brand
  primary: palette.orange500,
  primaryPressed: palette.orange600,
  primarySoft: '#FDF7F4', // prototype (computed)
  primaryMuted: '#FDF7F4', // prototype (computed)
  primaryBorder: '#F6C7AC', // prototype (computed)
  primaryText: palette.orange500, // brand orange for text too (decided)
  onPrimary: palette.white,

  secondary: palette.purple500,
  secondaryPressed: palette.purple600,
  secondarySoft: '#F5F3FF', // prototype (computed)
  secondaryMuted: palette.purple100,
  onSecondary: palette.white,

  // Kept for existing code: accent === secondary
  accent: palette.purple500,
  accentSoft: '#F5F3FF', // prototype (computed)

  // Surfaces
  background: '#F6FAFE', // prototype (computed)
  surface: '#FFFFFF', // prototype (computed)
  surfaceMuted: '#F3F5F9', // prototype (computed)
  /** loading placeholders: must stand out on both background and surface */
  skeleton: palette.grey200,
  border: '#E5E7EB', // prototype (computed)
  borderStrong: '#D1D5DC', // prototype .btn.g border
  divider: '#F0F1F4', // prototype (computed)
  overlay: 'rgba(16, 24, 40, 0.48)', // prototype (computed)
  backdrop: '#101828', // prototype (computed)
  mediaBackground: '#1B2333', // video player area
  mediaOverlay: 'rgba(17, 24, 39, 0.72)', // duration pill on thumbnails
  mediaControl: 'rgba(255, 255, 255, 0.16)', // play/pause disc on the player
  mediaTrack: 'rgba(255, 255, 255, 0.28)', // seek bar track

  // Text
  textPrimary: '#101828', // prototype (computed)
  textBody: '#364153', // prototype (computed)
  textSecondary: '#4A5565', // prototype (computed)
  textMuted: '#99A1AF', // prototype (computed)
  textLink: palette.purple500,
  textInverse: palette.white,
  textOnPrimary: palette.white,

  // Status (solid = bars/icons, soft = chip bg, text = AA-safe text on soft)
  success: '#16A34A', // prototype (computed)
  successSoft: '#F0FDF4', // prototype (computed)
  successText: '#16A34A', // prototype (computed)
  successBorder: '#A7E3BD', // attendance "P" cells
  info: palette.blue500,
  infoSoft: palette.blue100,
  infoText: palette.blue700,
  warning: '#B45309', // prototype (computed)
  warningSoft: '#FFF5E1', // prototype (computed)
  warningText: '#B45309', // prototype (computed)
  danger: '#DC2626', // prototype (computed)
  dangerSoft: '#FEF2F2', // prototype (computed)
  /** Lightest red tint: destructive dialog icon disc */
  dangerSubtle: palette.red50,
  dangerText: '#DC2626', // prototype (computed)
  dangerBorder: '#F5C2C2', // attendance "A" cells
  badge: palette.red500,
  /** "IST Event" chip */
  pink: '#BE185D',
  pinkSoft: '#FCE7F3',

  // Components
  progressTrack: '#EEF0F4', // prototype bar track (computed)
  tabActive: palette.orange500,
  tabActiveBg: '#FDF7F4', // prototype (computed)
  tabInactive: palette.grey500,
  avatarFrom: palette.purple300,
  avatarTo: palette.purple500,

  // Toasts (dark)
  toastBg: palette.toastNavy,
  toastText: palette.white,
  toastAction: palette.orange300,
  toastSuccess: palette.toastGreen,
  toastError: palette.toastRed,
  toastWarning: palette.toastAmber,
  toastNeutral: palette.toastSlate,

  // Code editor (Python syntax) + output console
  codeKeyword: palette.purple500,
  codeFunction: palette.orange500,
  codeNumber: palette.green700,
  codeString: palette.green700,
  codeComment: palette.grey400,
  consoleBg: '#101828', // prototype (computed)
  consoleText: '#F9FAFB',
  consoleMuted: palette.grey400,
  consoleSuccess: palette.green500,
  consoleError: '#F87171',
  /** level ring on the purple progress hero */
  ringProgress: palette.green500,
} as const;

export type ColorToken = keyof typeof lightColors;
export type ColorTokens = Record<ColorToken, string>;

/**
 * Dark mode — DRAFT values, pending design review (see docs/UI_COMPONENTS_PLAN.md §7).
 * Brand fills stay exactly #DD672A / #6C61C9; only surfaces, text and tints change.
 */
export const darkColors: ColorTokens = {
  primary: palette.orange500,
  primaryPressed: '#E87B43', // lighter on press in dark
  primarySoft: '#3A2318', // prototype
  primaryMuted: '#3A2416',
  primaryBorder: '#5A3420',
  primaryText: palette.orange500, // brand orange: ~5:1 on ink900
  onPrimary: palette.white,

  secondary: palette.purple500,
  secondaryPressed: '#7D73D4',
  secondarySoft: '#25214A', // prototype
  secondaryMuted: '#2A2547',
  onSecondary: palette.white,

  accent: palette.purple500,
  accentSoft: '#25214A', // prototype

  background: '#0D1020', // prototype
  surface: '#161A31', // prototype
  surfaceMuted: '#1D2240', // prototype
  skeleton: palette.ink700,
  border: '#272C4C', // prototype
  borderStrong: palette.ink600,
  divider: '#272C4C', // prototype
  overlay: 'rgba(0, 0, 0, 0.6)',
  backdrop: palette.black,
  mediaBackground: '#0E131C',
  mediaOverlay: 'rgba(0, 0, 0, 0.72)',
  mediaControl: 'rgba(255, 255, 255, 0.16)',
  mediaTrack: 'rgba(255, 255, 255, 0.28)',

  textPrimary: '#EEF0FA', // prototype
  textBody: '#EEF0FA', // prototype
  textSecondary: '#9AA1C4', // prototype
  textMuted: palette.grey500,
  textLink: palette.purple300, // #6C61C9 is only ~3.5:1 on dark; tint for text
  textInverse: palette.grey900,
  textOnPrimary: palette.white,

  success: '#22C55E',
  successSoft: '#13301F', // prototype
  successText: '#4ADE80',
  successBorder: '#1F5C38',
  info: palette.blue500,
  infoSoft: '#13233F',
  infoText: '#60A5FA',
  warning: palette.amber400,
  warningSoft: '#33290F', // prototype
  warningText: '#FBBF24',
  danger: '#EF4444',
  dangerSoft: '#3A1A17', // prototype
  dangerSubtle: '#3A1517',
  dangerText: '#F87171',
  dangerBorder: '#6B2424',
  badge: '#EF4444',
  pink: '#F472B6',
  pinkSoft: '#3B1426',

  progressTrack: palette.ink700,
  tabActive: palette.orange500,
  tabActiveBg: '#3A2416',
  tabInactive: palette.grey400,
  avatarFrom: palette.purple200,
  avatarTo: palette.purple400,

  toastBg: palette.ink750,
  toastText: '#F9FAFB',
  toastAction: palette.orange300,
  toastSuccess: palette.toastGreen,
  toastError: palette.toastRed,
  toastWarning: palette.toastAmber,
  toastNeutral: palette.toastSlate,

  codeKeyword: palette.purple300,
  codeFunction: palette.orange300,
  codeNumber: '#4ADE80',
  codeString: '#4ADE80',
  codeComment: palette.grey500,
  consoleBg: '#05080F',
  consoleText: '#F9FAFB',
  consoleMuted: palette.grey400,
  consoleSuccess: palette.green500,
  consoleError: '#F87171',
  ringProgress: palette.green500,
};

/** Leaderboard medals (rank circles, podium rings / numbers). Same in light and dark. */
export const medals = {
  gold: '#F5C04A',
  goldText: '#B7791F',
  silver: '#D1D5DB',
  silverText: '#6B7280',
  bronze: '#F2A877',
  bronzeText: '#C2410C',
} as const;

/** Two-stop diagonal gradients (thumbnails, banners). Same in light and dark. */
export const gradients = {
  secondary: [palette.purple500, palette.purple400],
  /** video player backdrop */
  media: ['#262C45', '#11131C'],
  /** Learn → Coding Platform "Learning Journey" */
  journey: ['#7166D4', '#8F86E8'],
  /** leaderboard "Your standing" hero */
  hero: ['#5246C9', '#8B7FE3'],
  /** podium blocks (top → bottom) */
  podiumGold: ['#F6CF5E', '#FBEDBE'],
  podiumSilver: ['#D9DCE2', '#F2F3F6'],
  podiumBronze: ['#F2AE84', '#FBE2D2'],
  primary: ['#D9773D', '#EAA26F'],
  /** My Profile avatar (light top-left → brand orange) */
  avatarPrimary: ['#EE8A4F', '#DC6428'],
  info: ['#3B82F6', '#6FA8FA'],
  success: ['#16A34A', '#4ACB7C'],
  /** Practice → "Recommended next" hero (indigo → violet) */
  practiceHero: ['#4F46E5', '#8B5DF6'],
} as const satisfies Record<string, readonly [string, string]>;

export type GradientName = keyof typeof gradients;
