# Endpoints the Quest app still needs from the backend

Updated 15 Dec 2026, after the API update that added 37 student routes ([QUEST-API-MOBILE.md](QUEST-API-MOBILE.md)). Almost everything the app asked for on 14 Dec has shipped; this list is what is left.

- **Status of everything:** [API-INTEGRATION-TRACKER.md](API-INTEGRATION-TRACKER.md).
- **No coding on the phone (decided 14 Dec 2026).** On mobile, Code Lab is read-only, so the app asks for nothing for running or submitting code. The judge still has to work for the web app.

**Priority:**
- **P1:** a core flow can't be tested.
- **P2:** a visible feature runs on demo data.
- **P3:** nice to have.

## 1. Still needed

| # | Ask | Why | Where the app uses it | Priority |
|---|---|---|---|---|
| F1 | **Test data for `teststudent`:**<br>- an open assessment and an opened diagnostic;<br>- a mentor with one task and one thread;<br>- GSoC mentee status with a shared review;<br>- an ICPC cohort in the interview stage, with slots;<br>- a hackathon with open registration (one solo, one team);<br>- a team contest with an invite;<br>- a finished contest they took part in (for appeals);<br>- one upsolve problem. | Most of the new routes return nothing for the test student, so we can't see the real response shapes or test the screens. | Assessments, Diagnostic, Mentor, Programs (GSoC, ICPC), Compete (hackathons, teams, appeals) | P1 |
| A5 | Turn on LMS sign-in on the test server, and send a test link. | `POST /auth/sso` answers `503 istc_sso_off` there. | **Opening the app from the LMS link** | P1 |
| S5 | Give `teststudent` 2–3 attempts on an open assessment, or reset its attempt after we test. | Each paper allows one attempt, so we can't test start, autosave and submit more than once. | **Learn → Assessments → Start** | P1 |
| D1 | **Diagnostic result says "pass".** After the test student's diagnostic (attempt 2, 0 of 9 marks), the result has `result_state: "pass"`, in the submit response and in `GET /quest/assessments`. The quiz itself says "there is no pass or fail". Send `null` (or a value like `"not_graded"`) for diagnostic papers. Also add the suggestion fields to QUEST-API-MOBILE.md: `skill`, `suggested_level`, `level_label`, `confidence`, `partial`, `levels[]`. | The app shows "Suggested levels ready" for now and ignores the "pass". The web shows a "pass" badge next to 0 / 9. | **Learn → Assessments → Completed** (and the web) | P2 |
| D2 | Reset the test student's diagnostic attempt (attempt 2, 15 Dec) when convenient. | We need to run it again on a phone build. | **Learn → Find my level** | P2 |
| B7 | Set up GitHub sign-in on the test server: `GET /me/github` answers `configured: false`. | GSoC students can't connect GitHub from the app, so pull requests can only be added by link. | **Programs → GSoC → GitHub** | P2 |
| B8 | Add interview slots to "ICPC 2027 Advanced Squad: Pune" (cohort 5) for the test student. | The booking screen is built, but the slot shape is a guess until there is a real slot. | **Programs → ICPC squad → Interview** | P2 |
| H1 | Hackathon round submissions from the app, or confirm they are web-only. | The spec lists it as "not built yet". | **Compete → a hackathon → round → Submit** | P3 |

## 2. Shipped on 15 Dec (for reference)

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
| K1 diagnostic | `GET` / `POST /quest/diagnostic`, then the assessment attempt routes |
| K6 Today plan | `GET /quest/plan/today`, `PUT /quest/plan/today/{key}` |
| K7 weekly goal | `GET /quest/home` → `weekly_goal` |
| Problem `skill`, `level`, `est_minutes` | In `GET /quest/problems` |
| Mastery `practice_problem_id` | In `GET /quest/mastery` → `focus.topics[]`, plus `problem_ids[]` and `suggested_level` |
| Mini-quest `xp` | In `GET /quest/mini-quests` |
