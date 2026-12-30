# IST Quest: module plan

Source of truth for screens: [IST-Quest-Platform-v6.html](IST-Quest-Platform-v6.html) (web prototype).
App: **IST Quest** · bundle / application id **`com.intellipaat.istquest`** · RN module name `ISTQuest`.

This app reuses the MyIST (IST Campus) foundation: theme tokens, `src/ui` design system,
Redux Toolkit + redux-persist (MMKV), apisauce client, Keychain tokens, `appStatus` gate,
feature-first folders and path aliases. Everything student-campus specific (Home, Campus,
Fees, old Learn/LMS, Communication Gym, Support tickets, face login) is removed.

## 1. Product rules (from the prototype's coverage page)

| Rule | What it means in the app |
|---|---|
| Single login, no registration | Opened from the IST LMS link (one-time SSO token, deep link). Fallback: LMS username/email + password. No sign-up, no forgot-password screen (reset happens in the LMS). |
| Quest is its own app | Own screens. Fees, Change password, Help & Support open the LMS. |
| Learning content stays in the LMS | Learn shows levels and topics; "Study these topics in the LMS" opens the LMS. No video/PDF players. |
| Only verified results go to Passport | Passport lists verified skills, merged contributions, final contest results. |
| Staff work happens in FacultyOS | No mentor/faculty screens in Quest. |
| Code runs in isolated infrastructure | Test (examples, never counts) vs Submit (hidden tests, counts). |
| No AI in the first release | Hints are written by faculty and unlock by rules. |

## 2. Navigation

Phone layout = the prototype's "bottom tab bar on phones".

```
Root stack
├── (logged out)  SignIn · Sso (deep link istquest://sso?token=…) · AccessBlocked (ineligible | suspended)
└── (logged in)   Main tabs + full-screen routes
    Main tabs (AppHeader on each: logo · search · Ask mentor · bell · streak pill · avatar menu)
    ├── Today      Today
    ├── Learn      Learn (skills → levels → exercises, /lp/*) → LearnXp · LearnSubject · LearnExercise · links to Assessments (own screen, not nested in the tab) → AssessmentAttempt
    ├── Practice   Practice (For you | All problems | Daily quests | Saved)
    ├── Compete    Compete (Contests | Hackathons | My results) → Hackathon · ContestResults
    └── Progress   Progress (Overview | Badges | Leaderboard | XP history | Appeals) → Passport
    Full screen (no tab bar)
    ├── CodeLab           problem + editor + Input/Output/Error + Test/Submit (Practice | Quest | Contest)
    ├── Programs          Explore | My program → Program · ProgramTask       (avatar menu, Today)
    ├── ContestRoom       live contest: countdown, problems, full standings
    ├── Mentor            "My mentor": doubt/task threads, check-in notes   (header "Ask mentor")
    ├── MentorThread
    ├── Notifications                                                        (header bell)
    ├── Profile           My Profile (read only)                             (avatar menu)
    └── Sheets/modals     Account menu · Register for contest · Ask mentor · Assessment result · Hackathon referral
```

Sidebar groups in the prototype → where they live on the phone:
`PRACTISE: Learn, Practice, Assessments` → Learn and Practice tabs (Assessments is its own full screen, opened from Learn, Today, notifications and the avatar menu).
`COMPETE: Compete, Programs` → Compete tab for Compete; Programs is its own full screen (avatar menu, Today "See all").
`SUPPORT: My mentor, Progress` → header "Ask mentor" button and the Progress tab.

## 3. Feature modules (`src/features/*`)

Each module: `api/ (dto, api, mappers) · models/ · store/ (slice, thunks, selectors) · hooks/ ·
components/ · screens/ · __mocks__/ (fixtures, mockApi, msw handlers) · index.ts`, tests next to code.

| # | Module | Prototype views | Screens | Key behaviour |
|---|---|---|---|---|
| 0 | `appStatus` (kept) | n/a | AppGate | force update, maintenance |
| 1 | `auth` (adapted) | `welcome`, `signin`, `inelig`, `suspended` | SignIn, Sso, AccessBlocked | SSO token exchange with 4 animated steps; LMS credential sign-in; Quest access status `active / ineligible / suspended`; logout |
| 2 | `today` | `today` | Today | Plan for today (3 steps, tick, ring), streak card (7-day dots, best), weekly goal ring, continue card, skills grid, coming up, mentor note, first-run tips tour |
| 3 | `learnPath` | `learn` | Learn, LearnXp, LearnSubject, LearnExercise | The student's Learn skills, each skill's levels ("You are here", locked, done), next exercise, exercises by difficulty, Learn XP, leaderboard and XP history. Replaced the six-level `skills` module and Find my level on 30 Dec 2026, when the backend retired them |
| 4 | `practice` | `practice` | Practice | For you (3 recommendations + "pick up where you stopped"), All problems (search, difficulty + skill chips, empty state), Daily quests (XP, progress, required, streak month calendar), Saved (bookmarks) |
| 5 | `codeLab` | `lab` | CodeLab | Read / Write / Test / Submit flow, statement + examples + limits, language picker (Python, C++, Java, JavaScript, C, SQL), autosaved drafts per problem+language, start over, Input/Output/Error tabs, custom input, test-case list with pass/fail, hints that unlock by rules, editorial after solving, submissions history, contest mode (hints off) |
| 6 | `assessments` | `assess`, `attempt`, results modal | Assessments, AssessmentAttempt | To do / Completed, timed paper, autosave + resume after disconnect, leave confirmation, result sheet (score ring, pass mark, by-topic bars, faculty note) |
| 7 | `compete` | `compete`, `room`, `results`, `hack` | Compete, ContestRoom, ContestResults, Hackathon | Contests list with capacity + countdown, registration sheet (rules), live room (problems, full standings table), results "not final yet", hackathons (teams, milestones, referrals), appeals |
| 8 | `programs` | `programs`, `thread` | Programs, ProgramTask | Explore with audience filters + how it works, apply, my program (GSoC weekly tasks, PRs, weekly report; ICPC team + screening), task thread |
| 9 | `mentor` | `doubts`, drawer | Mentor, MentorThread, AskMentorSheet | Threads attached to a task/problem/PR, status pills, unread, reply, check-in notes, mentor goal + next check-in |
| 10 | `progress` | `progress`, `passport` | Progress, Passport | XP + activity heatmap, badges, leaderboard (alias toggle "quiet_comet"), XP history, appeals, Passport (verified skills, contributions, contest results, copy link, PDF) |
| 11 | `notifications` | header bell | Notifications | list, unread dot |
| 12 | `profile` (adapted) | `profile`, account menu | Profile, AccountMenuSheet | read-only personal / academic / guardian / emergency details; menu: Passport, Profile, Fees & Dues (LMS), Change password (LMS), Help & Support (LMS), Logout |

Shared states on every screen (prototype `states` view): skeleton loading, empty, error + retry,
offline banner ("answers saved on this device"), slow-checking queue notice, no-permission notice.

## 4. Removed from MyIST

Features: `home`, `campus`, `fees`, `learn` (LMS lessons), `practice` (Communication Gym), `support`;
auth face login, forgot / change password screens; profile edit + fee banner.
UI: `VideoPlayer`, `VideoEmbed`, `LandscapeVideo`, `DateTimeField`. Services: `audio`, `files`.
Kept and moved: `CodeEditor`, `CodeKeyBar`, `pythonSyntax` → `codeLab`.

Packages removed: `react-native-nitro-sound`, `react-native-pdf`, `react-native-blob-util`,
`react-native-video`, `react-native-orientation-director`, `@react-native-documents/picker`,
`react-native-calendars`, `@react-native-community/datetimepicker`, `react-native-webview`,
`@react-native/new-app-screen`, `@react-navigation/material-top-tabs`, `react-native-pager-view`,
`@d11/react-native-fast-image`.

## 5. Build order

1. Foundation: rename native ids, remove old modules/packages, new navigation shell, AppHeader, mock API wiring. ✅
2. `auth` (SignIn, Sso, AccessBlocked, StartChoice) + `today`.
3. `learnPath` (Learn; replaced `skills` on 30 Dec).
4. `practice` + `codeLab`.
5. `assessments`.
6. `compete` (+ room, results, hackathon).
7. `programs` + `mentor`.
8. `progress` + Passport, `notifications`, `profile`.
9. TesterArmy suites rewritten per module (see `testerarmy/README.md`).

## 6. Test plan (TesterArmy, rewritten for Quest)

| Group | Covers |
|---|---|
| Smoke | launch → sign-in screen; sign in; 5 tabs load; avatar menu → logout |
| Auth | empty / invalid sign-in, wrong password, SSO link steps, not-eligible and paused screens, session persists |
| Today | plan ticks + ring, streak card, continue → Code Lab, skills → Learn, coming up links, mentor note actions |
| Learn | skill tabs, level path selection, locked levels, next exercise, exercises, Learn XP |
| Practice | tabs, search + filters + clear, bookmarks → Saved, quests progress, open problem |
| Code Lab | language switch keeps drafts, start over, Test vs Submit, hints unlock rules, contest mode |
| Assessments | list, start, autosave, leave dialog, result sheet |
| Compete | contests, register sheet, room standings, results, hackathon referral |
| Programs / Mentor | explore filters, how it works, task thread reply, ask mentor |
| Progress | tabs, alias toggle, passport copy link |
| Account | profile details, LMS links, logout cancel / confirm |
