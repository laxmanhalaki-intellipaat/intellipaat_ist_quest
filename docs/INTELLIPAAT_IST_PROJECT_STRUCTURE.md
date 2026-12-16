# intellipaat_ist — Project Blueprint & Folder Structure

A feature-first React Native (TypeScript) structure for the **Intellipaat IST** student app.
The modules are taken from the four bottom tabs in the designs: **Home, Learn, Campus, Practice**.

---

## 1. Goals of this structure

| Problem in the current app | Rule in the new project |
|---|---|
| `components/`, `api/`, `store/` are global and grow without limit | **Feature-first**: each feature owns its screens, components, API, slice, hooks and tests |
| Screens call axios directly, errors crash the app | **One API client** (apisauce) + typed services + one error handler |
| Reducers and persisted state are mixed together | **RTK slices** + **redux-persist** with an explicit whitelist; tokens go to Keychain, not to persist |
| Tests live in a separate place and are rare | Tests sit **next to the code** (`__tests__/`), with shared test utils and API mocks |
| Duplicate UI (cards, pills, progress bars) | **Design system** in `src/ui/` built on theme tokens |
| Deep relative imports (`../../../`) | **Path aliases** (`@app`, `@features`, `@ui`, …) |

**Dependency rule (enforced by ESLint):**

```
app  →  features  →  ui / services / store / hooks / utils / theme
features must NOT import from another feature's internals — only from its public index.ts
ui must NOT import from features or store
```

---

## 2. Tech stack & packages

### 2.1 Core

| Purpose | Package |
|---|---|
| Framework | `react-native` (latest stable, New Architecture on), `typescript` |
| Navigation | `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `@react-navigation/material-top-tabs`, `react-native-pager-view`, `react-native-screens`, `react-native-safe-area-context` |
| State | `@reduxjs/toolkit`, `react-redux` |
| Persistence | `redux-persist`, `react-native-mmkv` (storage engine; faster than AsyncStorage) |
| API | `apisauce` (wraps axios) |
| Secure storage | `react-native-keychain` (access/refresh tokens) |
| Env config | `react-native-config` (`.env.development`, `.env.staging`, `.env.production`) |
| Forms | `react-hook-form`, `zod`, `@hookform/resolvers` |
| Dates | `dayjs` (timetable, calendar, "In 1 wk", "In 10 days") |
| Calendar | `react-native-calendars` (Campus → Month / Week / Day) |
| Lists | `@shopify/flash-list` |
| Bottom sheets | `@gorhom/bottom-sheet`, `react-native-gesture-handler`, `react-native-reanimated` |
| Icons / SVG | `react-native-svg`, `lucide-react-native` (outline icons like in the designs) |
| Images | `@d11/react-native-fast-image` |
| Network status | `@react-native-community/netinfo` |
| Audio (Communication Gym) | `react-native-audio-recorder-player` or `react-native-nitro-sound`, `react-native-permissions` |
| Push / crash / remote config | `@react-native-firebase/app`, `/messaging`, `/crashlytics`, `/remote-config` |
| Toasts | `react-native-toast-message` |
| Splash | `react-native-bootsplash` |
| i18n (optional) | `i18next`, `react-i18next` |

### 2.2 Testing & quality

| Purpose | Package |
|---|---|
| Test runner | `jest`, `@react-native/jest-preset` (or `react-native` preset), `babel-jest` |
| Component tests | `@testing-library/react-native`, `@testing-library/jest-native` matchers (built into RNTL v12.4+) |
| Hooks tests | `renderHook` from `@testing-library/react-native` |
| API mocking | `msw` (intercepts apisauce/axios requests in Jest) — or `axios-mock-adapter` on `api.axiosInstance` |
| Test data | `@faker-js/faker` |
| Native module mocks | `react-native-mmkv` jest mock, `react-native-keychain` mock, `@react-native-async-storage/async-storage/jest/async-storage-mock`, `react-native-reanimated/mock`, `react-native-gesture-handler/jestSetup` |
| E2E | **Maestro** (YAML flows, simple CI) — or `detox` if you need grey-box sync |
| Lint / format | `eslint`, `@react-native/eslint-config`, `eslint-plugin-import`, `eslint-plugin-boundaries` (enforces the dependency rule), `prettier` |
| Git hooks | `husky`, `lint-staged`, `@commitlint/cli`, `@commitlint/config-conventional` |
| Aliases | `babel-plugin-module-resolver` |
| Dev tools | `reactotron-react-native`, `reactotron-redux` (dev only) |

---

## 3. Project initialisation

```bash
# 1. Create the app
npx @react-native-community/cli@latest init intellipaat_ist --package-name com.intellipaat.ist
cd intellipaat_ist

# 2. Navigation
yarn add @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs \
  @react-navigation/material-top-tabs react-native-pager-view \
  react-native-screens react-native-safe-area-context

# 3. State, persistence, API, storage
yarn add @reduxjs/toolkit react-redux redux-persist react-native-mmkv \
  apisauce react-native-keychain react-native-config @react-native-community/netinfo

# 4. UI & utilities
yarn add react-native-svg lucide-react-native @shopify/flash-list @gorhom/bottom-sheet \
  react-native-gesture-handler react-native-reanimated react-native-calendars \
  @d11/react-native-fast-image react-native-toast-message react-native-bootsplash \
  react-hook-form zod @hookform/resolvers dayjs

# 5. Firebase (optional at start)
yarn add @react-native-firebase/app @react-native-firebase/messaging \
  @react-native-firebase/crashlytics @react-native-firebase/remote-config

# 6. Dev / test
yarn add -D @testing-library/react-native msw @faker-js/faker \
  babel-plugin-module-resolver eslint-plugin-import eslint-plugin-boundaries \
  husky lint-staged @commitlint/cli @commitlint/config-conventional \
  reactotron-react-native reactotron-redux

# 7. iOS pods
cd ios && bundle install && bundle exec pod install && cd ..
```

---

## 4. Root folder structure

```
intellipaat_ist/
├── .github/
│   └── workflows/
│       ├── ci.yml                    # lint + typecheck + jest on every PR
│       └── e2e.yml                   # Maestro flows on main / nightly
├── .husky/
│   ├── pre-commit                    # lint-staged
│   └── commit-msg                    # commitlint
├── .maestro/                         # E2E flows (see §9)
│   ├── config.yaml
│   ├── flows/
│   │   ├── auth/login.yaml
│   │   ├── home/home-dashboard.yaml
│   │   ├── learn/open-subject.yaml
│   │   ├── campus/calendar-switch-view.yaml
│   │   └── practice/start-workout.yaml
│   └── subflows/
│       └── login-as-student.yaml
├── android/
├── ios/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CONVENTIONS.md                # naming, imports, commit rules
│   ├── TESTING.md
│   ├── ADDING_A_FEATURE.md
│   └── RELEASE.md
├── scripts/
│   ├── ios-archive.sh
│   ├── android-bundle.sh
│   └── generate-feature.js           # scaffolds a new feature module (see §6)
├── src/                              # all app code (see §5)
├── __mocks__/                        # global native-module mocks for Jest
│   ├── react-native-mmkv.ts
│   ├── react-native-keychain.ts
│   ├── react-native-config.ts
│   └── @react-native-firebase/
│       ├── messaging.ts
│       └── crashlytics.ts
├── .env.example                      # committed, no secrets
├── .env.development                  # git-ignored
├── .env.staging                      # git-ignored
├── .env.production                   # git-ignored
├── .eslintrc.js
├── .prettierrc.js
├── .gitignore
├── app.json
├── babel.config.js                   # module-resolver aliases
├── commitlint.config.js
├── index.js                          # registers src/app/App
├── jest.config.js
├── jest.setup.ts
├── metro.config.js
├── package.json
├── react-native.config.js            # fonts linking
├── tsconfig.json                     # strict + path aliases
└── README.md
```

---

## 5. `src/` folder structure

```
src/
├── app/                              # composition root — wires everything together
│   ├── App.tsx                       # <Providers><RootNavigator/></Providers>
│   ├── providers/
│   │   ├── AppProviders.tsx          # Redux, PersistGate, SafeArea, GestureHandler, BottomSheet, Theme, Toast
│   │   ├── ThemeProvider.tsx
│   │   └── __tests__/AppProviders.test.tsx
│   ├── bootstrap/
│   │   ├── initApp.ts                # hydrate tokens, remote config, push token, splash hide
│   │   ├── reactotron.ts             # dev only
│   │   └── __tests__/initApp.test.ts
│   └── navigation/
│       ├── RootNavigator.tsx         # Splash → Auth stack | Main tabs
│       ├── AuthNavigator.tsx
│       ├── MainTabNavigator.tsx      # Home | Learn | Campus | Practice (+ badge on Campus)
│       ├── linking.ts                # deep links / push notification routing
│       ├── navigationRef.ts          # navigate outside components
│       ├── routes.ts                 # route name constants
│       ├── types.ts                  # RootStackParamList, TabParamList, per-stack param lists
│       └── __tests__/
│           ├── RootNavigator.test.tsx
│           └── linking.test.ts
│
├── features/                         # one folder per business module (see §6 for anatomy)
│   ├── auth/
│   ├── home/
│   ├── learn/
│   ├── campus/
│   ├── practice/
│   ├── profile/
│   └── support/
│
├── ui/                               # design system — pure, presentational, no Redux / API
│   ├── primitives/
│   │   ├── Text/                     # Text.tsx, Text.types.ts, index.ts, __tests__/
│   │   ├── Box/
│   │   ├── Pressable/
│   │   ├── Icon/
│   │   └── Spacer/
│   ├── components/
│   │   ├── Avatar/                   # "AS" initials circle (header)
│   │   ├── Badge/                    # count badge (Campus 3, Notifications 3, Study material 7)
│   │   ├── StatusChip/               # "Overall 86%", "Done", "Developing", "Today · 3 classes"
│   │   ├── Button/                   # primary (orange), outline ("Start"), text-link ("View all ›")
│   │   ├── Card/                     # white rounded section card
│   │   ├── SectionHeader/            # title + subtitle + right action
│   │   ├── PillTabs/                 # Classroom | Coding Platform | My Progress … (scrollable)
│   │   ├── SegmentedControl/         # Month | Week | Day
│   │   ├── FilterChips/              # All | Python | HTML | IST Events | My events
│   │   ├── ProgressBar/              # horizontal progress (attendance, subject %, module %)
│   │   ├── DateBadge/                # OCT / 7 / WED tile
│   │   ├── ListRow/                  # icon + title + meta + chevron
│   │   ├── DataTable/                # Attendance + Marks tables (header row, NA cell)
│   │   ├── StatCard/                 # SCORE 72/100, CURRENT LEVEL, WEAKEST SKILL …
│   │   ├── Accordion/                # batch cards in Learn (IST, Gnu 1, Dy Patil 1 …)
│   │   ├── InitialsTile/             # DS / WD / DA / CN / DB coloured squares
│   │   ├── FloatingHelpButton/       # orange "?" FAB
│   │   ├── ScreenHeader/             # large title + avatar + optional tabs
│   │   ├── EmptyState/
│   │   ├── ErrorState/               # retry button, used by every feature
│   │   ├── Skeleton/
│   │   ├── BottomSheet/
│   │   └── index.ts
│   ├── layouts/
│   │   ├── Screen.tsx                # SafeArea + background + scroll + pull-to-refresh
│   │   └── TabScreen.tsx             # Screen + ScreenHeader + PillTabs
│   └── index.ts                      # public API: import { Card, ProgressBar } from '@ui'
│
├── theme/
│   ├── colors.ts                     # brand orange #E2672A, purple #6E5BD8, success, warning, info, grey scale
│   ├── typography.ts                 # font families, sizes, weights
│   ├── spacing.ts                    # 4-pt scale
│   ├── radii.ts
│   ├── shadows.ts
│   ├── subjectPalette.ts             # colour per subject initials tile / calendar bar
│   └── index.ts
│
├── services/                         # infrastructure — no UI
│   ├── api/
│   │   ├── client.ts                 # apisauce create({ baseURL: Config.API_URL, timeout })
│   │   ├── interceptors.ts           # attach token, refresh on 401 (queued), log in dev
│   │   ├── errors.ts                 # ApiError type + mapProblem(apisauce PROBLEM_CODE) → user message
│   │   ├── handleResponse.ts         # unwrap ApiResponse<T> → T or throw ApiError
│   │   ├── endpoints.ts              # all URL paths in one place
│   │   ├── types.ts                  # ApiEnvelope<T>, Paginated<T>
│   │   └── __tests__/
│   │       ├── client.test.ts
│   │       ├── interceptors.test.ts  # refresh-token queue
│   │       └── errors.test.ts
│   ├── storage/
│   │   ├── mmkv.ts                   # MMKV instance
│   │   ├── reduxPersistStorage.ts    # MMKV adapter for redux-persist
│   │   ├── secureStorage.ts          # Keychain: get/set/clear tokens
│   │   └── __tests__/
│   ├── notifications/
│   │   ├── push.ts                   # FCM permission, token, foreground handler
│   │   └── handlers.ts               # notification → navigation route
│   ├── analytics/
│   │   └── analytics.ts
│   ├── crash/
│   │   └── crashlytics.ts
│   ├── permissions/
│   │   └── microphone.ts             # used by Practice
│   └── audio/
│       └── recorder.ts               # record / stop / upload for Communication Gym
│
├── store/
│   ├── index.ts                      # configureStore + persistStore
│   ├── rootReducer.ts                # combineReducers of all feature slices + RESET on logout
│   ├── persistConfig.ts              # root persist config, whitelist, version, migrations
│   ├── migrations.ts                 # createMigrate versions
│   ├── hooks.ts                      # useAppDispatch, useAppSelector (typed)
│   ├── listenerMiddleware.ts         # side effects (e.g. logout → clear cache)
│   ├── types.ts                      # RootState, AppDispatch, AppThunk
│   └── __tests__/
│       ├── rootReducer.test.ts       # logout resets state
│       └── migrations.test.ts
│
├── hooks/                            # cross-feature hooks
│   ├── useNetworkStatus.ts
│   ├── useAppState.ts
│   ├── useRefreshOnFocus.ts
│   ├── useDebounce.ts
│   └── __tests__/
│
├── utils/                            # pure functions only, 100 % unit-tested
│   ├── date.ts                       # formatTimeRange("09:00","10:00"), relativeDay("In 1 wk")
│   ├── number.ts                     # percent(45,50) → 90, formatScore("45/50")
│   ├── string.ts                     # initials("Data Structures") → "DS"
│   ├── validation.ts                 # shared zod schemas (email, phone, otp)
│   ├── logger.ts
│   └── __tests__/
│       ├── date.test.ts
│       ├── number.test.ts
│       └── string.test.ts
│
├── config/
│   ├── env.ts                        # typed wrapper around react-native-config
│   ├── constants.ts                  # timeouts, page sizes, persist keys
│   └── featureFlags.ts               # remote-config backed flags
│
├── types/                            # global types only
│   ├── env.d.ts
│   ├── svg.d.ts
│   └── common.ts                     # ID, ISODate, Nullable<T>
│
├── assets/
│   ├── fonts/
│   ├── images/
│   ├── icons/                        # custom svg icons
│   └── lottie/
│
└── test/                             # shared test infrastructure (never imported by app code)
    ├── renderWithProviders.tsx       # render(ui, { preloadedState, store, navigation })
    ├── createTestStore.ts
    ├── navigationMock.ts
    ├── msw/
    │   ├── server.ts                 # setupServer(...handlers)
    │   └── handlers.ts               # merges feature handlers: [...homeHandlers, ...learnHandlers]
    └── factories/                    # faker-based builders, shared across features
        ├── user.factory.ts
        └── subject.factory.ts
```

---

## 6. Feature module anatomy (template)

Every feature follows the **same shape**. Only add folders that the feature needs.

```
features/<feature>/
├── api/
│   ├── <feature>.api.ts              # functions calling apiClient (apisauce)
│   ├── <feature>.mappers.ts          # DTO → domain model (snake_case → camelCase, dates)
│   ├── <feature>.dto.ts              # raw backend response types
│   └── __tests__/
│       ├── <feature>.api.test.ts
│       └── <feature>.mappers.test.ts
├── store/
│   ├── <feature>.slice.ts            # createSlice
│   ├── <feature>.thunks.ts           # createAsyncThunk calling api/
│   ├── <feature>.selectors.ts        # createSelector (memoised)
│   └── __tests__/
│       ├── <feature>.slice.test.ts
│       ├── <feature>.thunks.test.ts
│       └── <feature>.selectors.test.ts
├── screens/
│   └── <Name>Screen/
│       ├── <Name>Screen.tsx          # container: hooks + layout, no styling detail
│       ├── <Name>Screen.styles.ts
│       ├── index.ts
│       └── __tests__/<Name>Screen.test.tsx
├── components/                       # feature-only components
│   └── <Component>/
│       ├── <Component>.tsx
│       ├── <Component>.styles.ts
│       ├── index.ts
│       └── __tests__/<Component>.test.tsx
├── hooks/
│   ├── use<Something>.ts             # select + dispatch + derived data for screens
│   └── __tests__/
├── navigation/
│   ├── <Feature>Navigator.tsx        # stack for this tab
│   └── types.ts                      # <Feature>StackParamList
├── models/
│   └── <feature>.types.ts            # domain types used by UI
├── utils/                            # feature-only pure helpers (+ __tests__)
├── constants.ts
├── __mocks__/
│   ├── <feature>.fixtures.ts         # sample API payloads (mirror the designs)
│   └── <feature>.handlers.ts         # MSW handlers for this feature
└── index.ts                          # PUBLIC API: navigator, selectors, types other features may use
```

**Data flow:**

```
Screen → use<Feature>() hook → dispatch(thunk) → <feature>.api.ts → apiClient (apisauce)
                                     ↓
                     slice (status: idle|loading|succeeded|failed, data, error)
                                     ↓
Screen ← selectors ← store         Screen shows Skeleton / ErrorState / content
```

---

## 7. Feature modules (from the designs)

### 7.1 `features/auth`

```
auth/
├── api/            auth.api.ts (login, sendOtp, verifyOtp, refreshToken, logout), auth.dto.ts, auth.mappers.ts
├── store/          auth.slice.ts (user, isLoggedIn), auth.thunks.ts, auth.selectors.ts
├── screens/
│   ├── SplashScreen/
│   ├── LoginScreen/
│   ├── OtpVerifyScreen/
│   └── ForgotPasswordScreen/
├── components/     LoginForm/, OtpInput/, SocialLoginButtons/
├── hooks/          useAuth.ts, useLoginForm.ts
├── navigation/     AuthNavigator.tsx, types.ts
├── models/         auth.types.ts (User, Session)
├── __mocks__/      auth.fixtures.ts, auth.handlers.ts
└── index.ts
```

Tokens are stored with `services/storage/secureStorage.ts` (Keychain). Only `user` is persisted in Redux.

### 7.2 `features/home` — Home tab

Screen sections: *Welcome header · Today's Timetable · Events & Notifications · Attendance summary · Marks*.

```
home/
├── api/            home.api.ts (getDashboard, getTimetable(date)), home.dto.ts, home.mappers.ts
├── store/          home.slice.ts, home.thunks.ts, home.selectors.ts
├── screens/
│   └── HomeScreen/
├── components/
│   ├── WelcomeHeader/            # "Welcome User 👋" + Avatar
│   ├── TodayTimetableCard/       # prev / Today / next date switcher
│   ├── TimetableSlotCard/        # 09:00 – 10:00 · Data Structures (horizontal list)
│   ├── EventsNotificationsCard/  # header + "View all ›"
│   ├── LiveClassBanner/          # "LIVE CLASS TODAY" + "Click here"
│   ├── EventListItem/            # DateBadge + "In 1 wk" + title + time + chevron
│   ├── AttendanceSummaryCard/    # Overall 86% chip + top 5 subjects + "See all subjects ›"
│   ├── AttendanceRow/            # subject + ProgressBar (colour by %) + 45/50
│   ├── MarksTableCard/           # Unit 1 / Unit 2 / Unit 3, "NA" cells
│   └── MarksRow/
├── hooks/          useHomeDashboard.ts, useTimetableDate.ts
├── navigation/     HomeNavigator.tsx, types.ts
├── models/         home.types.ts (TimetableSlot, CampusEvent, AttendanceSummary, SubjectMarks)
├── utils/          attendanceColor.ts (≥85 green, ≥75 blue, <60 amber), relativeEventLabel.ts
├── __mocks__/      home.fixtures.ts, home.handlers.ts
└── index.ts
```

> Attendance and Events reuse **selectors/types from `campus`** through `@features/campus` public index — not by copying code.

### 7.3 `features/learn` — Learn tab

Top pill tabs: *Classroom · Coding Platform · My Progress*.

```
learn/
├── api/            learn.api.ts (getBatches, getSubjects(batchId), getSubjectDetail, getStudyMaterial,
│                   getProgress), learn.dto.ts, learn.mappers.ts
├── store/
│   ├── classroom.slice.ts        # batches, expanded batch id, subjects per batch
│   ├── progress.slice.ts
│   ├── learn.thunks.ts
│   └── learn.selectors.ts
├── screens/
│   ├── LearnScreen/              # ScreenHeader + PillTabs → renders one of the tab views
│   ├── SubjectDetailScreen/      # exercises / quizzes / case studies
│   ├── StudyMaterialScreen/
│   ├── ExerciseScreen/
│   ├── QuizScreen/
│   └── CaseStudyScreen/
├── tabs/                         # content of each pill tab (not navigable screens)
│   ├── ClassroomTab/
│   ├── CodingPlatformTab/
│   └── MyProgressTab/
├── components/
│   ├── BatchAccordion/           # "IST Intellipaat – B.Tech AI ML (2026 – 2030)" collapsible
│   ├── StudyMaterialChip/        # book icon + "Study material" + Badge 7
│   ├── SubjectRow/               # InitialsTile + title + "12 exercises · 4 quizzes · 3 case studies"
│   └── SubjectProgress/          # ProgressBar + 62% | "Not started"
├── hooks/          useBatches.ts, useSubjectDetail.ts, useLearnTabs.ts
├── navigation/     LearnNavigator.tsx, types.ts
├── models/         learn.types.ts (Batch, Subject, SubjectStats, StudyMaterial)
├── utils/          subjectMetaLabel.ts (pluralises "1 quiz" / "4 quizzes")
├── __mocks__/      learn.fixtures.ts, learn.handlers.ts
└── index.ts
```

### 7.4 `features/campus` — Campus tab

Top pill tabs: *Calendar · Attendance · Notifications (badge)*.

```
campus/
├── api/            campus.api.ts (getCalendar(month, filters), getDaySchedule(date), getAttendance,
│                   getNotifications, markNotificationRead, createMyEvent), campus.dto.ts, campus.mappers.ts
├── store/
│   ├── calendar.slice.ts         # view: month|week|day, selectedDate, activeFilters, eventsByDate
│   ├── attendance.slice.ts
│   ├── notifications.slice.ts    # list + unreadCount (drives tab badge)
│   ├── campus.thunks.ts
│   └── campus.selectors.ts       # selectUnreadCount, selectEventsForDate, selectOverallAttendance
├── screens/
│   ├── CampusScreen/             # ScreenHeader + PillTabs
│   ├── ClassDetailScreen/        # tap on "Operating Systems 09:00 – 10:00"
│   ├── EventDetailScreen/
│   ├── AllEventsScreen/          # Home "View all ›"
│   └── SubjectAttendanceScreen/  # Home "See all subjects ›"
├── tabs/
│   ├── CalendarTab/
│   ├── AttendanceTab/
│   └── NotificationsTab/
├── components/
│   ├── CalendarHeader/           # ‹ › "Oct 2026" + SegmentedControl(Month|Week|Day)
│   ├── CalendarFilterChips/      # All | Python | HTML | IST Events | My events
│   ├── MonthGrid/                # day cells with coloured bars
│   ├── WeekView/
│   ├── DayView/
│   ├── DayCell/                  # timetable bar / campus event bar / my-event outline bar, today highlight
│   ├── CalendarLegend/
│   ├── DayScheduleCard/          # "Fri, 23 Oct" + "Today · 3 classes"
│   ├── ScheduleItem/             # 09:00 | Operating Systems · Dr. Arvind Shetty ›
│   ├── AttendanceSubjectRow/
│   └── NotificationItem/
├── hooks/          useCalendar.ts, useDaySchedule.ts, useAttendance.ts, useNotifications.ts
├── navigation/     CampusNavigator.tsx, types.ts
├── models/         campus.types.ts (CalendarEvent { kind: 'timetable'|'campus'|'mine' }, ClassSession,
│                   SubjectAttendance, Notification)
├── utils/          buildMonthMatrix.ts, groupEventsByDate.ts
├── __mocks__/      campus.fixtures.ts, campus.handlers.ts
└── index.ts        # exports selectUnreadCount, selectOverallAttendance, types — used by Home & tab bar
```

### 7.5 `features/practice` — Practice tab

Top pill tabs: *Communication Gym · My Exams*. Communication Gym modules: *Pronunciation & Clarity, Speak / JAM, AI Conversation, Interview, Presentation, Workplace Communication*.

```
practice/
├── api/            practice.api.ts (getGymOverview, getTodayWorkout, getModules, getModuleLevels,
│                   getPrompt, submitRecording, getAttemptResult, getExams), practice.dto.ts, practice.mappers.ts
├── store/
│   ├── gym.slice.ts              # score, currentLevel, weakestSkill, lastImprovement, streak
│   ├── workout.slice.ts          # today's 3-step workout + status (done/inProgress/notStarted)
│   ├── modules.slice.ts
│   ├── session.slice.ts          # active recording session (NOT persisted)
│   ├── exams.slice.ts
│   ├── practice.thunks.ts
│   └── practice.selectors.ts
├── screens/
│   ├── PracticeScreen/           # ScreenHeader + PillTabs
│   ├── ModuleDetailScreen/       # levels list for a module
│   ├── AllModulesScreen/         # "View all ›"
│   ├── PracticeSessionScreen/    # prompt + record (JAM / Pronunciation card / Presentation)
│   ├── AiConversationScreen/     # chat-style turn-taking
│   ├── InterviewScreen/
│   ├── AttemptResultScreen/      # score breakdown, filler words, feedback
│   ├── ExamListScreen/
│   └── ExamDetailScreen/
├── tabs/
│   ├── CommunicationGymTab/
│   └── MyExamsTab/
├── components/
│   ├── RecommendedNextCard/      # purple gradient "JAM · Level 2" + "Practice now"
│   ├── GymStatsGrid/             # 2×2 StatCards: Score, Current level, Weakest skill, Last improvement
│   ├── TodayWorkoutCard/         # "1 / 3 · ~11 min"
│   ├── WorkoutStepRow/           # FIX A WEAKNESS / PROGRESS / APPLY IT + Done | Resume | Start
│   ├── StreakFooter/             # 🔥 5-day streak
│   ├── ModuleRow/                # icon + title + ProgressBar + % + "Level 6 of 24"
│   ├── RecordButton/
│   ├── Waveform/
│   └── ScoreBreakdown/
├── hooks/          useGymOverview.ts, useTodayWorkout.ts, useRecorder.ts, usePracticeSession.ts
├── navigation/     PracticeNavigator.tsx, types.ts
├── models/         practice.types.ts (GymOverview, WorkoutStep, PracticeModule, Level, Prompt, Attempt, Exam)
├── utils/          workoutStatus.ts, levelProgress.ts
├── __mocks__/      practice.fixtures.ts, practice.handlers.ts
└── index.ts
```

### 7.6 `features/profile`

Opened from the **AS avatar** on every tab.

```
profile/
├── api/            profile.api.ts (getProfile, updateProfile, uploadAvatar)
├── store/          profile.slice.ts, profile.thunks.ts, profile.selectors.ts
├── screens/        ProfileScreen/, EditProfileScreen/, SettingsScreen/, AboutScreen/
├── components/     ProfileHeader/, SettingsRow/, LogoutButton/
├── hooks/          useProfile.ts
├── navigation/     types.ts            # screens registered in RootNavigator (modal)
├── __mocks__/
└── index.ts
```

### 7.7 `features/support`

The orange **"?" floating button** on every tab.

```
support/
├── api/            support.api.ts (getFaqs, createTicket, getTickets)
├── store/          support.slice.ts
├── screens/        HelpCenterScreen/, CreateTicketScreen/, TicketListScreen/, TicketDetailScreen/
├── components/     HelpSheet/ (bottom sheet opened by FAB), FaqItem/, TicketCard/
├── hooks/          useHelpSheet.ts
├── __mocks__/
└── index.ts
```

---

## 8. Key implementation files

### 8.1 `src/services/api/client.ts` (apisauce)

```ts
import { create } from 'apisauce';
import { env } from '@config/env';
import { attachInterceptors } from './interceptors';

export const apiClient = create({
  baseURL: env.API_URL,
  timeout: 20000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

attachInterceptors(apiClient);
```

### 8.2 `src/services/api/handleResponse.ts`

```ts
import type { ApiResponse } from 'apisauce';
import { ApiError, mapProblem } from './errors';

export function handleResponse<T>(res: ApiResponse<T>): T {
  if (res.ok && res.data !== undefined) return res.data;
  throw new ApiError(mapProblem(res), res.status, res.data);
}
```

### 8.3 Feature API — `src/features/home/api/home.api.ts`

```ts
import { apiClient, endpoints, handleResponse } from '@services/api';
import type { DashboardDto } from './home.dto';
import { toDashboard } from './home.mappers';

export const homeApi = {
  getDashboard: async () =>
    toDashboard(handleResponse(await apiClient.get<DashboardDto>(endpoints.home.dashboard))),
};
```

### 8.4 `src/store/persistConfig.ts` (redux-persist)

```ts
import { reduxPersistStorage } from '@services/storage/reduxPersistStorage';
import { migrations } from './migrations';
import { createMigrate } from 'redux-persist';

export const rootPersistConfig = {
  key: 'root',
  version: 1,
  storage: reduxPersistStorage,
  whitelist: ['auth', 'profile', 'home'],   // cache for offline first paint
  blacklist: ['session'],                   // never persist live recording state
  migrate: createMigrate(migrations, { debug: __DEV__ }),
};
```

### 8.5 `src/store/index.ts`

```ts
import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import { rootReducer } from './rootReducer';
import { rootPersistConfig } from './persistConfig';
import { listenerMiddleware } from './listenerMiddleware';

export const setupStore = (preloadedState?: Partial<RootState>) =>
  configureStore({
    reducer: persistReducer(rootPersistConfig, rootReducer),
    preloadedState: preloadedState as any,
    middleware: getDefault =>
      getDefault({
        serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
      }).prepend(listenerMiddleware.middleware),
  });

export const store = setupStore();
export const persistor = persistStore(store);
export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
```

### 8.6 `tsconfig.json` aliases (mirror in `babel.config.js`)

```json
{
  "extends": "@react-native/typescript-config",
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@app/*": ["src/app/*"],
      "@features/*": ["src/features/*"],
      "@ui": ["src/ui"],
      "@ui/*": ["src/ui/*"],
      "@theme": ["src/theme"],
      "@services/*": ["src/services/*"],
      "@store": ["src/store"],
      "@store/*": ["src/store/*"],
      "@hooks/*": ["src/hooks/*"],
      "@utils/*": ["src/utils/*"],
      "@config/*": ["src/config/*"],
      "@assets/*": ["src/assets/*"],
      "@test/*": ["src/test/*"]
    }
  }
}
```

---

## 9. Testing strategy

| Layer | What to test | Tool | Location |
|---|---|---|---|
| Utils | pure functions (dates, percent, initials) | Jest | `utils/__tests__` |
| Mappers | DTO → model, null/NA handling | Jest | `features/*/api/__tests__` |
| API services | correct URL/params, error mapping | Jest + MSW | `features/*/api/__tests__` |
| Slices / thunks | pending/fulfilled/rejected states | Jest + `createTestStore` | `features/*/store/__tests__` |
| Selectors | derived data (overall %, unread count) | Jest | `features/*/store/__tests__` |
| Components | rendering, props, presses | RNTL | `*/components/*/__tests__` |
| Screens | loading → data → error → retry, navigation | RNTL + MSW + `renderWithProviders` | `*/screens/*/__tests__` |
| Persistence | whitelist, migrations, logout purge | Jest | `store/__tests__` |
| E2E | real flows on device/simulator | Maestro | `.maestro/flows` |

**Coverage targets:** `utils`, `mappers`, `slices`, `selectors` ≥ 90 %; components/screens ≥ 70 %.

### 9.1 `jest.config.js`

```js
module.exports = {
  preset: 'react-native',
  setupFiles: ['./node_modules/react-native-gesture-handler/jestSetup.js'],
  setupFilesAfterEnv: ['./jest.setup.ts'],
  moduleNameMapper: {
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@features/(.*)$': '<rootDir>/src/features/$1',
    '^@ui$': '<rootDir>/src/ui',
    '^@ui/(.*)$': '<rootDir>/src/ui/$1',
    '^@theme$': '<rootDir>/src/theme',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@store$': '<rootDir>/src/store',
    '^@store/(.*)$': '<rootDir>/src/store/$1',
    '^@hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@assets/(.*)$': '<rootDir>/src/assets/$1',
    '^@test/(.*)$': '<rootDir>/src/test/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*|@gorhom|@shopify|lucide-react-native|apisauce)/)',
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/__mocks__/**', '!src/test/**', '!src/**/index.ts'],
  coverageThreshold: { global: { branches: 70, functions: 75, lines: 80, statements: 80 } },
};
```

### 9.2 `jest.setup.ts`

```ts
import 'react-native-gesture-handler/jestSetup';
import { server } from '@test/msw/server';

jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### 9.3 `src/test/renderWithProviders.tsx`

```tsx
import React, { PropsWithChildren } from 'react';
import { render, RenderOptions } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { setupStore, RootState } from '@store';

type Options = Omit<RenderOptions, 'wrapper'> & {
  preloadedState?: Partial<RootState>;
  store?: ReturnType<typeof setupStore>;
};

export function renderWithProviders(
  ui: React.ReactElement,
  { preloadedState, store = setupStore(preloadedState), ...options }: Options = {},
) {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <NavigationContainer>{children}</NavigationContainer>
    </Provider>
  );
  return { store, ...render(ui, { wrapper: Wrapper, ...options }) };
}
```

### 9.4 Example screen test — `HomeScreen.test.tsx`

```tsx
import { screen, waitFor, fireEvent } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { HomeScreen } from '../HomeScreen';

it('shows dashboard sections', async () => {
  renderWithProviders(<HomeScreen />);
  expect(await screen.findByText("Today's Timetable")).toBeOnTheScreen();
  expect(screen.getByText('Overall 86%')).toBeOnTheScreen();
});

it('shows error state and retries', async () => {
  server.use(http.get('*/home/dashboard', () => HttpResponse.json({}, { status: 500 })));
  renderWithProviders(<HomeScreen />);
  fireEvent.press(await screen.findByText('Retry'));
  await waitFor(() => expect(screen.getByText("Today's Timetable")).toBeOnTheScreen());
});
```

### 9.5 `package.json` scripts

```json
{
  "scripts": {
    "android": "react-native run-android",
    "android:staging": "ENVFILE=.env.staging react-native run-android",
    "ios": "react-native run-ios",
    "ios:staging": "ENVFILE=.env.staging react-native run-ios",
    "start": "react-native start",
    "lint": "eslint . --ext .ts,.tsx",
    "lint:fix": "eslint . --ext .ts,.tsx --fix",
    "typecheck": "tsc --noEmit",
    "format": "prettier --write \"src/**/*.{ts,tsx}\"",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "e2e": "maestro test .maestro/flows",
    "feature:new": "node scripts/generate-feature.js",
    "prepare": "husky"
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write", "jest --bail --findRelatedTests --passWithNoTests"]
  }
}
```

---

## 10. Naming conventions

| Item | Convention | Example |
|---|---|---|
| Folders for components/screens | PascalCase | `TodayTimetableCard/` |
| Feature folders | lowercase / kebab | `practice/`, `communication-gym/` (if split) |
| Components | PascalCase `.tsx` | `ProgressBar.tsx` |
| Hooks | `useX.ts` | `useTodayWorkout.ts` |
| Slices / API / selectors | `<feature>.<role>.ts` | `campus.selectors.ts` |
| Tests | same name + `.test.ts(x)` in `__tests__/` | `campus.selectors.test.ts` |
| Fixtures / MSW handlers | `<feature>.fixtures.ts`, `<feature>.handlers.ts` | `home.handlers.ts` |
| testID | `<feature>.<screen>.<element>` | `home.attendance.seeAll` (used by RNTL + Maestro) |
| Route names | PascalCase constants in `routes.ts` | `Routes.SubjectDetail` |

---

## 11. Checklist to add a new feature

1. `yarn feature:new <name>` (or copy the template in §6).
2. Define DTO + domain types, write mappers **with tests first**.
3. Add endpoints to `services/api/endpoints.ts`, implement `<feature>.api.ts`.
4. Create slice + thunks + selectors, register reducer in `store/rootReducer.ts`; decide persist whitelist.
5. Add fixtures + MSW handlers, register in `src/test/msw/handlers.ts`.
6. Build components from `@ui` first; create feature components only when not reusable.
7. Build screens with loading / empty / error states; add `testID`s.
8. Register navigator and param types; export the public API in `index.ts`.
9. Add one Maestro flow for the main path.
10. `yarn lint && yarn typecheck && yarn test:coverage` must pass before PR.
