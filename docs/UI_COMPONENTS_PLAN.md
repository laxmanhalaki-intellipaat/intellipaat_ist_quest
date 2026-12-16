# UI Theme & Component Plan

How we turn the designs (Home dashboard, Toasts) into a design system in `src/ui/` and feature components in `src/features/*`.
Theme tokens are already implemented in `src/theme/`.

---

## 1. Theme (implemented)

### 1.1 Brand

| Token | Value | Used for |
|---|---|---|
| `primary` | `#DD672A` | "Click here" button, FAB, active tab, date-badge month band, "In 1 wk", live dot |
| `primaryPressed` | `#C4571E` | pressed state of primary fills |
| `primarySoft` / `primaryBorder` | `#FDF4EF` / `#F6C9AF` | "LIVE CLASS TODAY" banner |
| `primaryMuted` (`tabActiveBg`) | `#FBE4D7` | pill behind the active tab icon |
| `secondary` | `#6C61C9` | "View all ›", "See all subjects ›" links, avatar gradient end |
| `secondarySoft` / `secondaryMuted` | `#F1EFFB` / `#E2DFF6` | secondary chips / selected states (Learn, Practice) |

### 1.2 Surfaces & text

| Token | Value | Notes |
|---|---|---|
| `background` | `#F5F7FB` | cool grey page background |
| `surface` | `#FFFFFF` | section cards |
| `border` | `#E3E6EB` | timetable slots, event items, icon buttons |
| `divider` | `#ECEEF2` | table row separators |
| `textPrimary` | `#111827` | headings |
| `textBody` | `#374151` | table rows |
| `textSecondary` | `#6B7280` | subtitles, times, inactive tab |
| `textMuted` | `#9CA3AF` | "NA" cells, disabled |
| `textLink` | `#6C61C9` | links (= secondary) |

### 1.3 Status

Every status has three tokens: a solid colour for bars and icons, a soft colour for chip backgrounds, and a text colour that is safe to put on the soft colour.

| Status | Solid | Soft | Text | Example |
|---|---|---|---|---|
| success | `#16A34A` | `#D3F3E0` | `#15803D` | "Overall 86%", attendance ≥ 85 % |
| info | `#3B82F6` | `#DBEAFE` | `#1D4ED8` | attendance 75–84 % |
| warning | `#F5B83D` | `#FEF3C7` | `#B45309` | attendance 60–74 % |
| danger | `#DC2626` | `#FEE2E2` | `#B91C1C` | attendance < 60 %, errors |
| badge | `#E5383B` | — | white | Campus "3" badge |

### 1.4 Toasts (dark surface)

`toastBg #111827` · `toastText #FFF` · `toastAction #F4A673` (Undo / Retry)
Icon circles: `toastSuccess #22B55E` · `toastError #DC2626` · `toastWarning #F59E0B` · `toastNeutral #4B5563`

### 1.5 Typography (pt, measured from the 393-pt-wide designs)

| Variant | Size / line | Weight | Example |
|---|---|---|---|
| `display` | 30 / 36 | bold | "Welcome User 👋" |
| `title` | 19 / 24 | semibold | "Today's Timetable", "Attendance" |
| `subtitle` | 15 / 20 | semibold | event titles, slot subject |
| `bodyLarge` | 15 / 22 | regular | toast message |
| `body` | 14 / 20 | regular | table rows |
| `caption` | 13 / 18 | regular | "What's happening on campus", "2:00 PM" |
| `captionStrong` | 12 / 16 | semibold | "In 1 wk", "Overall 86%" |
| `overline` | 11 / 14 | semibold, uppercase, +0.8 | "SUBJECTS", "LIVE CLASS TODAY", "OCT" |
| `button` | 15 / 20 | semibold | "Click here", "View all ›" |
| `numeric` | 14 / 20 | tabular digits | "45/50" |
| `dateNumber` | 22 / 26 | bold | date-badge day "7" |
| `tabLabel` | 12 / 16 | medium | tab bar |

Font: **Roboto** on both platforms, bundled in the app (see Decided, §6). React Navigation chrome, such as tab labels, uses it too, via `src/app/navigation/navigationTheme.ts`.

### 1.6 Layout, radii, elevation

- **Layout:** screen padding 16, card padding 16, gap between cards 16, gap between list items 12, table row 44, minimum touch target 44, FAB 56, toast 16 pt above the tab bar.
- **Radii:** `sm 8` (icon buttons, "Click here"), `md 12` (event items, slots, toasts, date badge), `lg 16` (section cards), `pill` (chips, avatar, badge, FAB).
- **Shadows:** `card` (almost flat), `raised` (toasts), `floating` (FAB, orange-tinted).
- **Motion:** toast 4 s, pressed opacity 0.85 / scale 0.97.

---

## 2. Where a component lives

```
Appears in 2+ features, or is purely visual with no domain types   →  src/ui/
Knows about a domain type (TimetableSlot, CampusEvent, Subject…)   →  src/features/<feature>/components/
Navigation chrome (tab bar)                                         →  src/app/navigation/
```

Feature components are **compositions of `@ui` components**. They map a domain model to UI props and add no new styling primitives.

---

## 3. Component inventory

### 3.1 `src/ui/primitives`

| Component | Purpose | Key props |
|---|---|---|
| `Text` ✅ | every piece of text | `variant`, `color` (token), `align`, `numberOfLines` |
| `Icon` | wraps lucide; token colours and sizes | `name` / `icon`, `size: 'sm'\|'md'\|'lg'`, `color` |
| `Pressable` | press feedback (opacity/scale), `hitSlop` to 44 pt, a11y role | `onPress`, `feedback: 'opacity'\|'scale'\|'none'` |

> We skip `Box` and `Spacer` from the blueprint. `View` with `StyleSheet` and `gap` covers them with less abstraction.

### 3.2 `src/ui/components`

| Component | Seen in design | Props sketch |
|---|---|---|
| `Card` ✅ | every white section | `padding?`, `children` |
| `SectionHeader` | "Events & Notifications / What's happening on campus · View all ›" | `title`, `subtitle?`, `actionLabel?`, `onAction?`, `right?` |
| `Button` | "Click here" | `variant: 'primary'\|'secondary'\|'outline'\|'ghost'`, `size: 'sm'\|'md'`, `label`, `loading?`, `icon?` |
| `LinkButton` | "View all ›", "See all subjects ›" | `label`, `onPress`, `tone: 'secondary'\|'primary'`, chevron on by default |
| `IconButton` | ‹ › date arrows | `icon`, `accessibilityLabel` (required), `variant: 'outline'\|'ghost'` |
| `Badge` | Campus "3" | `count`, `max=99`, `tone` |
| `StatusChip` | "Overall 86%" | `label`, `tone: success\|info\|warning\|danger\|neutral\|primary` |
| `ProgressBar` | attendance bars | `value 0–1`, `tone`, `width?`, `height=6` |
| `Divider` | table rows | `inset?` |
| `Avatar` | "AS" circle | `name` → initials, `size`, gradient (`react-native-svg`) |
| `DateBadge` | OCT / 7 / WED tile | `date: ISODate` (formats itself with dayjs) |
| `DateStepper` | "‹ Today ›" | `label`, `onPrev`, `onNext`, `onPressLabel?` (also Campus calendar header) |
| `Callout` | "LIVE CLASS TODAY" banner | `tone='primary'`, `overline`, `title`, `action?: {label,onPress}`, `live?` (pulsing dot) |
| `OutlinedItem` | event row container | `onPress?`, `left?`, `children`, `chevron?` |
| `DataTable` | Attendance + Marks | `columns: {key,title,align,width}[]`, `rows`, `renderCell?`, `emptyCell='NA'` |
| `Fab` | orange "?" | `icon`, `onPress`, `accessibilityLabel` |
| `ScreenHeader` ✅ | "Welcome User 👋" + avatar | `title`, `right?` (extend: `subtitle?`) |
| `HorizontalList` | timetable slot carousel | wraps FlashList horizontal, snap, `gap=12` |
| `Skeleton` | loading per section | `width`, `height`, `radius`; `Skeleton.Card` presets |
| `EmptyState` | no events / no classes | `icon`, `title`, `message?`, `action?` |
| `ErrorState` | failed section | `message`, `onRetry` (label "Retry") |

### 3.3 `src/ui/feedback/toast` (from the Toasts design)

One dark toast style, built on `react-native-toast-message` with a custom `toastConfig`. Screens never import the library directly. They use our API:

```ts
toast.success('Event added to your calendar');
toast.success('Receipt downloaded', { icon: Download });
toast.error("Couldn't submit. Check your connection.", { action: { label: 'Retry', onPress } });
toast.warning('Payment is being verified · up to 30 min', { icon: Clock });
toast.neutral('Event deleted', { icon: Trash2, action: { label: 'Undo', onPress: undo } });
toast.offline(onRetry); // preset: WifiOff + "You're offline. Showing saved data." + Retry
```

| Variant | Icon circle | Default icon |
|---|---|---|
| success | `toastSuccess` | Check |
| error | `toastError` | X |
| warning | `toastWarning` | Clock |
| neutral | `toastNeutral` | Info |

Rules: bottom position, `tabBarHeight + 16` offset, 4 s auto-dismiss, one toast at a time, radius 12, `raised` shadow, message max 2 lines. Pressing the action dismisses the toast.
`getErrorMessage(ApiError)` from `@services/api` connects API failures to `toast.error`.

### 3.4 `src/ui/layouts`

| Component | Purpose |
|---|---|
| `Screen` ✅ | SafeArea + background + scroll + pull-to-refresh; add bottom padding for the FAB |
| `TabScreen` | `Screen` + `ScreenHeader` + `PillTabs` (Learn, Campus, Practice) |

### 3.5 `src/app/navigation`

| Component | Notes |
|---|---|
| `TabBar` | custom `tabBar` for bottom tabs: orange-tinted pill behind the active icon, orange label, `Badge` on Campus driven by `selectUnreadCount` |

Icons: Home `House` · Learn `BookOpen` · Campus `Landmark` · Practice `SquareTerminal` (already set).

### 3.6 Home feature (`src/features/home/components`)

| Component | Built from |
|---|---|
| `WelcomeHeader` | `ScreenHeader` + `Avatar` (taps to Profile) |
| `TodayTimetableCard` | `Card` + `SectionHeader(right=DateStepper)` + `HorizontalList<TimetableSlotCard>` |
| `TimetableSlotCard` | `OutlinedItem`-style box: time (`caption`) + subject (`subtitle`, 2 lines) |
| `EventsNotificationsCard` | `Card` + `SectionHeader(LinkButton)` + `LiveClassBanner` + `EventListItem[]` |
| `LiveClassBanner` | `Callout` + `Button(primary, sm)` |
| `EventListItem` | `OutlinedItem` + `DateBadge` + relative label (`captionStrong`, `primaryText`) + title + time |
| `AttendanceSummaryCard` | `Card` + `SectionHeader(right=StatusChip)` + `DataTable(renderCell → AttendanceCell)` + `LinkButton` |
| `AttendanceCell` | `ProgressBar(tone=attendanceTone(%))` + `numeric` "45/50" |
| `MarksTableCard` | `Card` + `DataTable` (Unit 1/2/3, "NA" muted) |

`attendanceTone(percent)` in `src/utils/attendance.ts` (implemented and tested): ≥ 85 → success (green) · 75–84 → info (blue) · 60–74 → warning (amber) · < 60 → danger (red). Home and Campus both use it.

---

## 4. Build order

| Phase | Deliverable | Done when |
|---|---|---|
| **0** ✅ | Theme tokens, `Text`, `Card`, `Screen`, `ScreenHeader` | merged |
| **1** | Primitives: `Icon`, `Pressable` | tests for press, a11y, hitSlop |
| **2** | Core: `Button`, `LinkButton`, `IconButton`, `Badge`, `StatusChip`, `ProgressBar`, `Divider`, `Avatar`, `SectionHeader` | each has a test and appears in the Gallery |
| **3** | Composite: `DateBadge`, `DateStepper`, `Callout`, `OutlinedItem`, `DataTable`, `HorizontalList`, `Fab`, `Skeleton`, `EmptyState`, `ErrorState` | same |
| **4** | Shell: custom `TabBar` with badge, global `Fab` (support), toast system + `toast` API | App test covers tab switch and a toast |
| **5** | Home feature: models → fixtures (mirror the design data) → MSW handlers → slice/thunk → components → `HomeScreen` with skeleton / error / content | screen test: loading → data → error → retry |

Phases 1–3 are independent per component and can be split across developers.

### Component Gallery (dev only)

Rather than adding Storybook, add a `__DEV__`-only `DevGallery` screen in `src/app/dev/` that renders every `@ui` component in all variants. It's reachable from a long-press on the avatar in dev builds. It costs no extra tooling, and we can review components on a real device next to the Figma frames.

---

## 5. Conventions for every `@ui` component

- Folder `Name/` → `Name.tsx`, `Name.styles.ts` (if more than a few styles), `index.ts`, `__tests__/Name.test.tsx`.
- Colours **only through `useTheme()` or `makeStyles(t => …)`**. Never put a static colour into `StyleSheet.create` (ESLint blocks importing `palette`, `lightColors` and `darkColors`). Spacing, radii and type come from `@theme`. No hex codes in components.
- Props use **tokens**, not raw values: `tone="success"`, not `color="#16A34A"`.
- Every pressable has `accessibilityRole`. Icon-only buttons require `accessibilityLabel`.
- Pass a `testID` through. Feature code uses `<feature>.<screen>.<element>` (e.g. `home.attendance.seeAll`).
- No Redux, API or navigation imports inside `src/ui/` (ESLint boundaries enforce this).

---

## 6. Open questions

1. **Dark palette sign-off.** The dark values in `darkColors` are a draft made by engineering. Design needs to review them, or supply dark frames for Home and Toasts (see §7).

### Decided

- **Attendance bands:** ≥ 85 green · 75–84 blue · 60–74 amber · < 60 red.
- **Dark mode:** planned now. The foundation is built and every component is written for both schemes (see §7).

- **Brand colours exactly as in the design:** primary `#DD672A`, secondary `#6C61C9`. Orange text also uses `#DD672A` (`primaryText = primary`), even where small text falls below AA contrast.
- **Font: Roboto** (as in the designs), shipped as static files in `src/assets/fonts`: Regular 400, Medium 500, SemiBold 600, Bold 700. Licence (OFL 1.1) is in `docs/licenses/OFL-Roboto.txt`. Each weight has its own file, so styles set only `fontFamily` (`Roboto-SemiBold`, etc.). Never combine it with `fontWeight`, which makes Android add fake bold. To add another weight: drop in the file, add it to `fontFamilies`, then run `yarn fonts:link && yarn pods`.

---

## 7. Dark mode plan

### 7.1 What is built (foundation)

| Piece | File | What it does |
|---|---|---|
| Two colour sets | `src/theme/colors.ts` | `lightColors` and `darkColors` have the **same token names** (`ColorTokens`), so components never branch on the scheme |
| Theme objects | `src/theme/themes.ts` | `lightTheme` / `darkTheme`: colours + `isDark` + scheme-specific shadows (dark cards: no shadow, hairline border) |
| Hook + styles | `src/theme/ThemeContext.tsx` | `useTheme()` and `makeStyles(t => …)`, which creates styles once per theme and caches them |
| User setting | `features/profile` → `preferences` slice | `'system' \| 'light' \| 'dark'`, default `system`; persisted and **kept across logout** |
| Provider | `src/app/providers/ThemeProvider.tsx` | resolves setting + OS scheme + feature flag into the active theme; sits after `PersistGate` so there's no flash of the wrong theme |
| Flag | `src/config/featureFlags.ts` | `darkMode: __DEV__`: on in dev builds, **off in release** until the palette is signed off |
| Chrome | `App.tsx`, `navigationTheme.ts`, `MainTabNavigator` | status-bar style, navigation theme and tab bar follow the theme |
| Guard | `.eslintrc.js` | blocks importing raw colours outside `src/theme` |

Already migrated: `Text`, `Card`, `Screen`, `ScreenHeader`, tab bar.

### 7.2 Rules for every new component

```tsx
const useStyles = makeStyles(t => ({
  row: { backgroundColor: t.colors.surface, borderColor: t.colors.border },
}));

export function ListRow() {
  const styles = useStyles();
  const { colors } = useTheme(); // for non-style props: icon color, RefreshControl tint…
  …
}
```

- Use **semantic tokens** (`surface`, `textSecondary`, `successSoft`), never `palette.*`.
- Icon colours come from `colors.*` via `useTheme()`. Don't hard-code `#fff` on coloured backgrounds; use `onPrimary` / `onSecondary`.
- Elevation: use `t.shadows.*`. In dark mode it switches to a border automatically for `Card`. Other raised surfaces should follow the same pattern (`t.isDark ? border : shadow`).
- Images and illustrations: provide a dark variant or a transparent PNG/SVG, and never bake a white background into an image.
- Test both schemes: wrap in `<ThemeContext.Provider value={darkTheme}>` (see `Text.test.tsx`).
- The DevGallery screen gets a Light / Dark / System switch so every component is reviewed in both.

### 7.3 Draft dark palette

| Role | Light | Dark (draft) |
|---|---|---|
| background | `#F5F7FB` | `#0B0F17` |
| surface (cards) | `#FFFFFF` | `#151A23` |
| border | `#E3E6EB` | `#2A3241` |
| textPrimary | `#111827` | `#F3F4F6` |
| textSecondary | `#6B7280` | `#9CA3AF` |
| primary (fills, orange text) | `#DD672A` | `#DD672A` (unchanged, about 5:1 on dark surface) |
| secondary (fills) | `#6C61C9` | `#6C61C9` (unchanged) |
| textLink | `#6C61C9` | `#A79FE8` (brand purple is only about 3.5:1 on dark, so text uses a tint) |
| status soft backgrounds | light tints | deep tints (`#12301F`, `#13233F`, `#33270F`, `#3A1517`) |
| toast | `#111827` | `#262E3B` (lifted so it separates from the dark page) |

Brand fills stay exactly as in the designs. Only surfaces, text and tints change.

### 7.4 Remaining steps

| # | Step | Owner |
|---|---|---|
| 1 | Review the draft palette, or deliver dark frames for Home + Toasts | Design |
| 2 | Build Phase 1–3 components with `makeStyles` and check them in DevGallery in both schemes | Dev |
| 3 | Appearance setting in Profile → Settings (System / Light / Dark) dispatching `themePreferenceChanged` | Dev (profile feature) |
| 4 | Native: dark splash (`react-native-bootsplash` dark variant) and Android `values-night` window background so cold start doesn't flash white | Dev |
| 5 | Third-party UI: calendar (`react-native-calendars` theme prop), bottom sheet background/handle, toast config: all fed from `useTheme()` | Dev |
| 6 | QA pass on both schemes (Maestro flow run with the simulator in dark appearance) | QA |
| 7 | Flip `featureFlags.darkMode` to `true` for release (later from Remote Config) | Product |
