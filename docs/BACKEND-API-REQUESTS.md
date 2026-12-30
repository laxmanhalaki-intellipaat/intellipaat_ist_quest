# Endpoints the Quest app still needs from the backend

Updated 15 Dec 2026, after the API update that added 37 student routes ([QUEST-API-MOBILE.md](QUEST-API-MOBILE.md)). Almost everything the app asked for on 14 Dec has shipped; this list is what is left. Section 2 (30 Dec) has open questions on team rules.

- **Status of everything:** [API-INTEGRATION-TRACKER.md](API-INTEGRATION-TRACKER.md).
- **No coding on the phone (decided 14 Dec 2026).** On mobile, Code Lab is read-only, so the app asks for nothing for running or submitting code. The judge still has to work for the web app.

**Priority:**
- **P1:** a core flow can't be tested.
- **P2:** a visible feature runs on demo data.
- **P3:** nice to have.

## 1. Still needed

| # | Ask | Why | Where the app uses it | Priority |
|---|---|---|---|---|
| F1 | **Test data for `teststudent`:**<br>- an open assessment;<br>- a mentor with one task and one thread;<br>- GSoC mentee status with a shared review;<br>- an ICPC cohort in the interview stage, with slots;<br>- a hackathon with open registration (one solo, one team);<br>- a team contest with an invite;<br>- a finished contest they took part in (for appeals);<br>- one upsolve problem. | Most of the new routes return nothing for the test student, so we can't see the real response shapes or test the screens. | Assessments, Mentor, Programs (GSoC, ICPC), Compete (hackathons, teams, appeals) | P1 |
| A5 | Turn on LMS sign-in on the test server, and send a test link. | `POST /auth/sso` answers `503 istc_sso_off` there. | **Opening the app from the LMS link** | P1 |
| S5 | Give `teststudent` 2–3 attempts on an open assessment, or reset its attempt after we test. | Each paper allows one attempt, so we can't test start, autosave and submit more than once. | **Learn → Assessments → Start** | P1 |
| B7 | Set up GitHub sign-in on the test server: `GET /me/github` answers `configured: false`. | GSoC students can't connect GitHub from the app, so pull requests can only be added by link. | **Programs → GSoC → GitHub** | P2 |
| B8 | Add interview slots to "ICPC 2027 Advanced Squad: Pune" (cohort 5) for the test student. | The booking screen is built, but the slot shape is a guess until there is a real slot. | **Programs → ICPC squad → Interview** | P2 |
| H1 | Hackathon round submissions from the app, or confirm they are web-only. | The spec lists it as "not built yet". | **Compete → a hackathon → round → Submit** | P3 |

**Answered on 30 Dec 2026** by the backend's new `APP-API.md` and `APP-API-SHAPES.md`:
- **D3 (and D1, D2):** the old skill levels were retired on purpose. `GET /quest/mastery` and `GET /quest/diagnostic` only answer empty, for old app versions, and `POST /quest/diagnostic` is gone. The app now uses Learn (`/lp/*`) and no longer calls them.
- **H1:** there is no route yet for hackathon round submissions. It stays in the list above.
- **B8:** the interview slot shape is now documented; the test slots are still needed.

## 2. Open questions: team rules

Added 30 Dec 2026. Compete → Teams is built on `/quest/teams`. The spec doesn't say what the server does in these cases. "App now" is what the app does until we have an answer; it follows the web page's rules.

| # | Question | App now | Priority |
|---|---|---|---|
| T1 | **Captain leaves a forming team** (`POST /quest/teams/{id}/leave`). Does another member become captain, is the team closed, or is it refused? What if the captain is the only member? | The captain can leave, like any member. | P2 |
| T2 | **Locking with invites still pending** (`POST /quest/teams/{id}/lock`). Are the invites cancelled, or can they still be accepted afterwards? | Lock is enabled once enough members have joined; pending invites don't block it. | P2 |
| T3 | **After locking.** Can a team ever be unlocked, or a member leave or be removed? If so, by whom? | No actions on a locked team. The lock dialog says nobody can be invited or leave after this. | P2 |
| T4 | **Team size.** Does the server also refuse a lock below `min_size`? Do pending invites count towards `max_size`? | Lock needs `min_size` joined members. The invite box is hidden when members plus pending invites reach `max_size`. | P3 |
| T5 | **Error codes.** Which codes and messages can invite, lock, leave, accept and decline return? Do any of them need `revision` (the spec lists `409 qst_conflict` for teams)? | Shows the server's `message` on the team's card. `revision` is not sent. | P3 |

## 3. Shipped on 15 Dec (for reference)

| Asked as | Shipped as |
|---|---|
| A1 SSO | `POST /auth/sso` |
| A2 profile fields | `GET /me` → `profile` |
| A3 account summary | `GET /me/account` |
| A4 ask for access | `GET` / `POST /quest/access/request` |
| S1–S4 assessments | `POST /quest/assessments/{id}/attempts`, `GET /quest/assessments/attempts/{id}`, `PUT …/answers`, `POST …/submit`; result has `pass_mark`, `by_topic`, `faculty_note` |
| M1–M7 mentor | `GET /quest/mentor/questions/{id}`, `POST /quest/mentor/questions`, `…/messages`, `…/read`, `…/resolve`, `…/reopen`; `GET /quest/mentor/tasks/{id}`, `POST …/submit`, `…/messages` |
| P1–P4 programs | `GET /quest/programs/{id}`, `POST …/apply`, `…/reports`, `…/pull-requests`; `POST /quest/mentor/reviews/{id}/response` |
| P5 GitHub on mobile | `POST /me/github/connect { return_url: "istquest://github" }` |
| P6 ICPC interview | `GET` / `POST` / `DELETE /quest/icpc/cohorts/{id}/interview` |
| C1–C2 hackathons | `GET /quest/hackathons/{id}`, `POST …/register`, `…/withdraw`; hackathon teams through `/quest/teams` |
| C3 appeals | `POST /quest/contests/{id}/appeals`, `GET /quest/appeals`, `POST /quest/appeals/{id}/withdraw` |
| K2 leaderboard | Already existed: ist-core `GET /rewards/leaderboards`, `GET /rewards/leaderboards/{id}` (what the web uses) |
| K3–K5 which routes for privacy, XP, badges, passport | Answered by the web app: ist-core `/rewards/me/privacy`, `/rewards/me`, `/rewards/me/transactions`, `/rewards/me/badges`, `/rewards/grants`, `/passport/me`, `/passport/me/portfolio` |
| C4 referrals | `GET` / `POST /quest/hackathons/{id}/referrals` |
| C5 outside hackathons | `GET` / `POST /quest/hackathon-claims` (path differs from our proposal) |
| K1 diagnostic | Retired on 30 Dec; the app no longer uses it |
| K6 Today plan | `GET /quest/plan/today`, `PUT /quest/plan/today/{key}` |
| K7 weekly goal | `GET /quest/home` → `weekly_goal` |
| Problem `skill`, `level`, `est_minutes` | In `GET /quest/problems` |
| Mastery `practice_problem_id` | Retired on 30 Dec with `GET /quest/mastery` |
| Mini-quest `xp` | In `GET /quest/mini-quests` |
