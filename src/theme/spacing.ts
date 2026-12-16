/** 4-pt scale: spacing(1) = 4, spacing(4) = 16 */
export const spacing = (n: number) => n * 4;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Layout constants taken from the designs. */
export const layout = {
  screenPaddingX: 16,
  /** card inner padding — 16 top/bottom, 14 left/right */
  cardPaddingY: 16,
  cardPaddingX: 14,
  /** @deprecated use cardPaddingY / cardPaddingX */
  cardPadding: 16,
  cardGap: 16, // between section cards
  listGap: 12, // between event items / slots
  rowHeight: 40, // table rows
  minTouch: 44, // a11y minimum hit target
  tabBarHeight: 64, // excluding bottom safe-area inset
  fabSize: 56,
  fabOffset: 16,
  toastOffset: 16, // above tab bar
  hairline: 1,
} as const;

export const sizes = {
  iconSm: 16,
  iconMd: 20,
  iconLg: 24,
  avatarSm: 32,
  avatarMd: 36, // header avatar "AS"
  avatarLg: 56,
  dateBadge: 46, // width of the OCT / 7 / WED tile
  dateBadgeBand: 16,
  progressHeight: 5,
  progressWidth: 64,
  iconButton: 30,
  headerButton: 36,
  buttonSm: 32,
  buttonMd: 40, // prototype .btn
  chipSm: 22, // prototype .tag
  chipMd: 26,
  slotWidth: 131, // timetable slot card
  slotMinHeight: 83,
  pillTab: 34, // Classroom / Coding Platform tabs height
  initialsTile: 40,
  tabPillWidth: 48,
  tabPillHeight: 28,
  scoreColumn: 40, // "45/50" in attendance
  unitColumn: 54, // UNIT 1 / 2 / 3 in marks
  liveDot: 8,
  badgeMin: 18,
} as const;
