# IST Quest app: API integration tracker

Tracks which IST API routes the mobile app uses, and which features are still waiting on the backend. Update this file when a route ships or a screen is wired.

- **API spec:** [QUEST-API-MOBILE.md](QUEST-API-MOBILE.md) (15 Dec 2026 version: 79 student routes, up from 42).
- **What we still need from the backend:** [BACKEND-API-REQUESTS.md](BACKEND-API-REQUESTS.md)
- **Server:** `https://tlms.intellipaat.com/ist/api/wp-json/ist/v1` (test). Set in `API_URL` in `.env`.
- **App code:** the typed client is in [`src/services/api/quest`](../src/services/api/quest). Each feature maps the responses in `src/features/<feature>/api/`.
- **Last checked:** 15 Dec 2026 (Phase 1 wired the same day). All 37 new student routes answer on the test server (checked without a login: they return `istc_not_logged_in`, not `rest_no_route`). `/quest/leaderboard` doesn't exist, but the leaderboard is ist-core `/rewards/leaderboards`, which the web app uses. On 15 Dec we wired XP, badges, leaderboards, privacy, prizes, Passport and the appeals list to the same ist-core routes the web app calls, so Progress shows the same data as the web.

## Status key

| Status | Meaning | Who acts |
|---|---|---|
| **Done** | The app calls the route and the screen shows real data. | No one |
| **Verify** | Wired, but the route returned no data or never finished on the test server, so the shape is a guess. | Backend: add test data or fix. App: check the screen once data exists. |
| **App to do** | The route exists on the server, but the app doesn't call it yet. **Phase** says when we pick it up (see [section 1](#1-integration-plan-for-the-15-dec-routes)). | App team |
| **Waiting on backend** | No route exists. The app shows demo data or saves on the phone only. | Backend team |
| **Off on mobile** | Wired in the app, but turned off: students don't code on the phone (decided 14 Dec 2026). `MOBILE_CODING=true` in `.env` turns it back on. | No one, unless the decision changes |

**30 Dec 2026:** the backend sent `APP-API.md` and `APP-API-SHAPES.md`. Every documented route is on the test server. The app's mappers were corrected to match; those fixes are covered by tests, not yet seen with live data. Token refresh now keeps the student signed in when the refresh fails for a passing reason (no connection, server error, `409 istc_refresh_rotated`), and signs out only when the server refuses the token.

**30 Dec 2026, Learn:** `GET /quest/mastery` and `GET` / `POST /quest/diagnostic` are retired by the backend and no longer called. The "Find my level" screen is removed; old `istquest://diagnostic` and `istquest://learnpath` links open Learn. A diagnostic paper that staff add to Assessments can still be taken there.

## Summary

| Status | Count |
|---|---|
| Done | 54 |
| Verify | 20 |
| App to do | 13 |
| Waiting on backend | 1 |
| Off on mobile | 4 |

Counts are rows in the tables below (a row can cover several routes). On 14 Dec it was 27 / 4 / 10 / 18 / 3: the backend shipped all but two of the waiting items on 15 Dec (leaderboard and hackathon round submissions are left), and several were split into more rows. Later on 15 Dec, Progress (XP, badges, leaderboard, privacy, passport, appeals list) moved to Done: the leaderboard was never missing, it lives in ist-core. In the evening of 15 Dec, Programs (ICPC rebuilt to match the web, program detail, apply, GSoC reports, PRs, reviews, interview), the hackathon hub, the Passport profile and achievement detail, and learning paths (new) were wired: 43 → 51 Done. Writes that would change the test student's real data (apply, reports, register, quiz submit…) are Verify until we test them with the backend team. On 16 Dec, Passport editing (profile, achievements with proof links, public page) moved from App to do to three Verify rows.

## 1. Integration plan for the 15 Dec routes

Each phase:
1. Call the routes on the test server with the test student, and save the responses in `__samples__/`.
2. Add the DTOs and `questApi` methods.
3. Write the mappers, then replace the `fromFixture(...)` / "No API yet" code.
4. Add the routes to the mock and tests.
5. Mark the rows **Done** here.

| Phase | What | Why first | Rows |
|---|---|---|---|
| **1. Core flows** ✅ wired 15 Dec | SSO sign-in from the LMS link; taking an assessment (start, resume, autosave, submit, full result); mentor threads (full thread, ask, reply, mark read, solve / reopen) and mentor tasks (detail, submit, reply) | These were the P1 blockers. Today they run on demo data or save on the phone only. | 7 |
| **2. Today, Practice, Skills** ✅ wired 15 Dec, except the server plan | Server Today plan and ticks (replaces the plan the app builds itself, so web and phone match by design); weekly goal; problem skill, level and time; quest XP; "Practise this topic" problem; diagnostic quiz ("Find my level"); "Ask my campus office" | Visible on the first screens students see. | 7 |
| **3. Programs** ✅ wired 15 Dec | Program detail; apply to any program (GSoC, hackathon, ICPC); GSoC weekly report, add PR, respond to a review, GitHub connect with the `istquest://github` return; ICPC interview booking | Program screens have built buttons that do nothing yet. | 7 |
| **4. Compete** (hackathon part ✅ 15 Dec) | ~~Hackathon detail, register and withdraw, hackathon teams~~; contest appeals and the appeals list; startup referrals; outside-hackathon claims | Needs test data (B1) to check properly. | 7 |
| **5. Account and leftovers** | Profile extra fields; account summary (fees due, tickets, password); push devices; notification preferences; ~~XP / badges / passport~~ (done 15 Dec); contest withdraw button; team invites; "My submissions" tab; leftover small items | Lower priority. Some wait on backend answers. | 10 |

Check list for each phase: `npx tsc --noEmit`, `npx eslint src`, `npx jest`, then a run on the device against the test server.

## 2. Open items for backend

| # | Item | Impact in the app | Ask |
|---|---|---|---|
| B1 | **Test data.** The test student has nothing for most of the new routes. | We can't check the real response shapes, so these screens stay on guessed types. | Give `teststudent`: an open assessment and a diagnostic, a mentor with a task and a thread, GSoC mentee status with a shared review, an ICPC cohort with interview slots, a hackathon with open registration (solo and team), a team contest with an invite, a finished contest they took part in (for appeals), and one upsolve problem. |
| B5 | **Turn on LMS sign-in on the test server.** `POST /auth/sso` answers `503 istc_sso_off`. | We can't test opening the app from the LMS link. | Turn it on, and send a test link. |
| B6 | **A spare attempt for the test student** on an open assessment (or a way to reset attempts). | We haven't run start, autosave and submit on the real server, because each paper allows one attempt. | Allow 2–3 attempts on "Python basics quiz", or reset it after we test. |
| B7 | **GitHub sign-in on the test server.** `GET /me/github` answers `configured: false`. | GSoC students can't connect GitHub, so PRs are added by link only. | Set up the GitHub app on the test server. |
| B4 | **Hackathon round submissions** from the app: no route. | The hackathon hub can't submit a round. | Add the route, or confirm submissions are web-only. |
| — | ~~SSO, taking assessments, mentor writes~~ | Shipped 15 Dec. | Done |
| — | ~~B2 leaderboard, B3 which XP / passport routes~~ | Answered by the web app: it uses ist-core `/rewards/*` and `/passport/me`. Wired 15 Dec. | Done |

## 3. Sign-in and account (ist-core)

| Feature | Route | Status | Notes |
|---|---|---|---|
| Sign in | `POST /auth/login` | Done | Sends `device: android \| ios`. A wrong password shows the server message. |
| Forgot password (16 Dec) | `POST /auth/forgot-password`, `POST /auth/reset-password` | Verify | Sign in → "Reset it here": username → emailed 6-digit code → code + new password, which signs the student in. Built and tested on the mock; not yet run on the test server (it sends a real email). |
| Change password (16 Dec) | `POST /auth/change-password` | Verify | Account → Change Password, and My Profile. Saves the new tokens so this device stays signed in. Built and tested on the mock; not yet run on the test server. |
| Stay signed in | `POST /auth/refresh` | Done | Saves the new refresh token every time (it rotates). If the refresh fails, the app signs out. |
| Log out | `POST /auth/logout` | Done | |
| Open from LMS link | `POST /auth/sso` | Verify | Wired 15 Dec: sends `device`, and each `istc_sso_*` error has its own message. The test server answers `503 istc_sso_off` ("not set up on this server yet"), so the real exchange is untested. |
| Quest access gate | `GET /quest/access` | Done | When access is not allowed, the blocked screen shows the server's `message`. |
| "Ask my campus office" (blocked screen) | `GET` / `POST /quest/access/request` | Done | Sends the request; while pending the button reads "Request sent" with the date. After a decline: the office's reason and "You can ask again on <date>"; the button is hidden until `can_request`. |
| Profile | `GET /me` | Done | Name, email, roll no, class, semester, batch, college. Mentor name comes from `/quest/mentor`. |
| Profile: DOB, gender, phone, address, guardians, emergency contact, blood group | `GET /me` → `profile` | App to do | **Phase 5.** Read only. The cards show "—" or are hidden now. |
| Account menu: fees due, open tickets, password changed | `GET /me/account` | App to do | **Phase 5.** Hidden now. |
| Push device registration | `GET/POST/DELETE /me/devices` | App to do | **Phase 5.** The app doesn't register an FCM token yet. |

## 4. Today and Practice

| Feature | Route | Status | Notes |
|---|---|---|---|
| Today screen | `GET /quest/home` | Done | Streak, assignments, mini quests, contests. 31 Dec: the server stopped sending `assignments` and `mini_quests` here, and `/quest/assignments`, `/quest/mini-quests` and `/quest/assessments` return 404 (`rest_no_route`); Today and Practice show without them. |
| Today: plan steps and ticks | `GET /quest/plan/today`, `PUT /quest/plan/today/{key}` | App to do | **Phase 2, on hold: needs a decision.** The web does not use this route yet (checked 15 Dec); it builds the plan itself, and so does the app now to match it. The server plan has 5 steps for the test student (quest, assignment, practice problem, assessment, weekly goal). Replaces the plan the app builds from `/quest/home`. Disable the tick on `auto_done` steps. Map `target.type` + `id` to app screens (`target.route` is a web path). |
| Today: weekly goal | `GET /quest/home` → `weekly_goal` | Done | "0/5 · Solve 5 problems this week to reach your goal". Hidden when null. (Before: built from the next assignment.) The web has no weekly goal card. |
| Today: mentor note "Mark as read" | `POST /quest/mentor/questions/{id}/read` | Done | |
| Streak and calendar | `GET /quest/streak` | Done | |
| Problem list and filters | `GET /quest/problems`; `?skill=&sort=`; `GET /lp/paths` | Done | Rows show the tags as sent, like the web. 30 Dec: Skill (the learning paths, sent as `skill=<path id>`) and Sort by (`oldest`, `easiest`, `hardest`, `title`; default newest), as on the web. |
| Problem skill, level, time estimate | `GET /quest/problems` → `skill`, `level`, `est_minutes` | Done | Rows read "Python L3 · graphs · bfs · grid · ~30 min". Skill chips come from the server skills (before, the skill was guessed from tags and every sample problem counted as DSA). |
| Practice "For you" cards | `GET /quest/home`, `/quest/mini-quests`, `/quest/problems` | Done | Same rules as the web app: up to 2 assignments, today's open quest, then one new problem. "Pick up where you stopped" lists up to 5 tried problems. The Daily quests badge counts open quests only. |
| Practice "My submissions" tab | `GET /quest/submissions`, `/quest/submissions/{id}` | Done | 30 Dec: 25 at a time with "Show more"; a row opens the submission with its facts and code. |
| Practice "Topics" tab | `GET /quest/topics`, `/quest/topics/{id}`, `/quest/topics/{id}/sets/{setId}` | Done | 30 Dec: topic → its problem sets → their problems, as on the web. |
| Practice "Assignments" tab | `GET /quest/assignments` | Done | 30 Dec: the web's statuses and order (finished last). |
| Bookmark | `POST` / `DELETE /quest/problems/{id}/bookmark` | Done | |
| Daily and weekly quests | `GET /quest/mini-quests`, `GET /quest/mini-quests/{id}` | Done | An upcoming quest returns 404 until it opens; the app shows "Opens soon". |
| Quest XP chip | `GET /quest/mini-quests` → `xp` | Done | "+15 XP" on quest cards; hidden when null. |
| Assignments | `GET /quest/assignments` | Done | Used by Today, Practice and Mentor. |
| Assignment detail | `GET /quest/assignments/{id}` | Done | The Assignment screen, opened from Practice, Today and Mentor. |
| Practice summary | `GET /quest/practice-summary` | Done | Used by Progress. |
| Quest profile | `GET /quest/me` | App to do | **Phase 5.** `is_icpc` and `college` are not used yet. |
| Leaderboard alias, opt out | ist-core `GET` / `PUT /rewards/me/privacy` | Done | Same as the web: "Hide my name" applies at once; a new alias waits for staff approval (pending and rejected states are shown). `PUT /quest/me/profile` is not used. |

## 5. Code Lab (read-only on mobile)

Students don't write code on the phone. Code Lab on mobile shows the problem and the student's submissions, with a **Solve on the web** card: *Open on the web*, *Send to myself* (share sheet) and *Copy link*. The link is `{WEB_APP_URL}/quest/problems/<slug>?ctx=<type>&cid=<id>`, the web app's own format; `WEB_APP_URL` is set in `.env`.

| Feature | Route | Status | Notes |
|---|---|---|---|
| Problem, examples, released hints | `GET /quest/problems/{ref}` | Done | Sends `context_type` / `context_id` for assignment, contest and mini quest. |
| My submissions | `GET /quest/submissions?problem_id=` | Done | Shown on the problem screen. |
| Solve on the web (handoff) | web app link, no API | Done | The mode pill says "submit on the web to keep your streak" for daily quests. |
| Draft load and save | `GET` / `PUT /quest/drafts` | Off on mobile | Not loaded in read-only mode. |
| Run, Submit, verdict | `POST /quest/runs`, `/quest/submissions` and their `GET`s | Off on mobile | Never tested end to end: the test judge didn't finish runs on 14 Dec. Test against a working judge before turning `MOBILE_CODING` on. |
| Languages | `GET /quest/runtimes` | Off on mobile | Only needed for the editor. |
| Upsolve context | `context_type=upsolve` | App to do | **Phase 5.** ICPC "problems to redo" open without the upsolve context (affects the web link too). |

## 6. Compete

| Feature | Route | Status | Notes |
|---|---|---|---|
| Contest list (upcoming, past) | `GET /quest/contests`, `?when=past` | Done | Countdowns use `server_time`. |
| Contest detail and room | `GET /quest/contests/{id}` | Done | |
| Register | `POST /quest/contests/{id}/register` | Done | |
| Register as a team | `POST /quest/teams`, `/teams/{id}/invite`, then register with `team_id` | Verify | No team contest on the test server (B1). |
| Withdraw | `POST /quest/contests/{id}/withdraw` | App to do | **Phase 5.** Wired in the API layer; no button on any screen. |
| Scoreboard | `GET /quest/contests/{id}/scoreboard` | Done | A 409 `qst_not_started` shows empty standings. |
| My results, analysis | `GET /quest/contests/{id}/analysis` | Done | |
| Raise an appeal | `POST /quest/contests/{id}/appeals` | App to do | **Phase 4.** Use `about_options` from `/quest/appeals` for the reasons. On `qst_appeal_exists`, show the existing appeal. |
| Teams tab: list, create, invite, lock, leave, accept or decline | `GET/POST /quest/teams`, `/teams/{id}/invite\|lock\|leave`, `/team-invites/{id}/accept\|decline` | Verify | Wired 30 Dec as Compete → Teams, same rules as the web page. The list is checked on the test server. The writes are not called there, to avoid changing the test student's real teams; checked against the mock. |
| Hackathons list | `GET /quest/hackathons` | Done | Real shape checked 15 Dec (IST Build Sprint 2027). Compete shows status, organiser, dates, team size and mode. |
| Hackathon hub detail | `GET /quest/hackathons/{id or slug}` | Done | Wired 15 Dec: about, rules, tracks, problem statements (capacity, versions, resources), rounds, awards, my team, `register_blockers`. An open round shows "Submit on web" (opens the web hackathons page; B4). |
| Register for, withdraw from a hackathon | `POST /quest/hackathons/{id}/register`, `/withdraw` | Verify | Wired 15 Dec. Blockers replace the Register button; "I accept the rules" tick; optional problem choice; withdraw asks first. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| Hackathon team | `POST /quest/teams` with `context_type: hackathon`, invite, lock, then register with `team_id` | Verify | Wired 15 Dec: create, invite by roll number / email / id, lock (captain), then register. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| Hackathon round submission | none | Waiting on backend | B4. |
| Startup referral | `GET` / `POST /quest/hackathons/{id}/referrals` | App to do | **Phase 4.** Use `program_options`, `can_request` and `request_blockers`. |
| Outside-hackathon claims | `GET` / `POST /quest/hackathon-claims` | App to do | **Phase 4.** The path is `/quest/hackathon-claims` (not the `/quest/hackathons/claims` we proposed). Show `rejection_reason` and allow a resend. |

## 7. Programs

| Feature | Route | Status | Notes |
|---|---|---|---|
| Programs (ICPC, GSoC, hackathon cohorts) | `GET /quest/programs` | Done | |
| Program detail | `GET /quest/programs/{id}` | Done | Wired 15 Dec: new Program screen (stages, my application with answers, mentor, milestones, weekly reports, reviews, PRs). The GSoC view uses it too; the demo parts are gone. Programs → a task now shows the task's thread and sends replies to `POST /quest/mentor/tasks/{id}/messages`. |
| Apply to a program (GSoC, hackathon, ICPC) | `POST /quest/programs/{id}/apply` | Verify | Wired 15 Dec for every type (ICPC cohorts too); one field per question, all required; `qst_missing_answers` and `qst_closed` shown inline. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| ICPC dashboard | `GET /quest/icpc` | Done | Rebuilt 15 Dec to match the web ICPC page: track banner, 4 stats, cohorts (status, stages, Apply), my teams, my contests, upsolve, official ICPC events. Real data checked. |
| ICPC: book, move or cancel the coach interview | `GET` / `POST` / `DELETE /quest/icpc/cohorts/{id}/interview` | Verify | Wired 15 Dec (Interview card on the ICPC program). The test student can book but there are no slots yet, so the slot shape is guessed (B1). |
| GSoC: weekly report | `POST /quest/programs/{id}/reports` | Verify | Wired 15 Dec: week picker from `report_weeks`, edit while `can_edit`. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| GSoC: add a pull request | `POST /quest/programs/{id}/pull-requests` | Verify | Wired 15 Dec; checks the link, handles `qst_bad_pr_url` and `qst_pr_taken`. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| GSoC: respond to a mentor review | `POST /quest/mentor/reviews/{id}/response` | Verify | Wired 15 Dec: Acknowledge / Reply / Dispute. Not called on the test server, to avoid changing the test student's real data; checked against the mock. |
| GSoC: connect GitHub | ist-core `POST /me/github/connect { return_url: "istquest://github" }`, `GET` / `DELETE /me/github` | Verify | Wired 15 Dec; `istquest://github` opens Programs. The test server answers `configured: false`, so the app says GitHub isn't set up yet (B7). 30 Dec: the app now opens `authorize_url` from the answer (it read `url` before). |

## 8. Learn, Assessments, Mentor, Progress, Notifications

| Feature | Route | Status | Notes |
|---|---|---|---|
| Assessments list and results | `GET /quest/assessments` | Done | 30 Dec: handles every `result_state` (`qualified`, `not_qualified`, `withheld`, `pending`), papers with no time limit, cancelled papers, `instructions`, and asks for the access code when `needs_code`. |
| Full result: pass mark, topic breakdown, faculty note | `GET /quest/assessments` → `result.pass_mark`, `by_topic`, `faculty_note` | Done | The note block stays hidden while `faculty_note` is null. |
| Take an assessment | `POST /quest/assessments/{id}/attempts`, `GET /quest/assessments/attempts/{id}`, `PUT …/answers`, `POST …/submit` | Verify | Wired 15 Dec. Start or resume on the server (also from another device); the timer uses `server_time`; each answer autosaves, and submit sends every answer again. Only single-choice questions are answered in the app; other types show "Answer it on the web". The paper shape is checked against a real attempt (`GET …/attempts/1`). Start, save and submit were not called on the test server, because the test student has one attempt per paper. |
| Mentor, tasks, questions, meetings, milestones, From faculty | `GET /quest/mentor` | Done | `meetings[]`, `milestones[]` and `assignments[].progress.done` are newer than QUEST-API-MOBILE.md (15 Dec); field names come from the web app's code (29 Dec). |
| Mentor: full thread | `GET /quest/mentor/questions/{id}` | Done | Loaded when a thread opens. A task's thread also shows unread on the task. |
| Mentor: ask, reply, solve, reopen, mark read | `POST /quest/mentor/questions`, `/{id}/messages`, `/{id}/resolve`, `/{id}/reopen`, `/{id}/read` | Verify | Wired 15 Dec; the server's copy of the thread replaces the one on screen, and errors show the server's message. Not called on the test server, to avoid sending real messages to the mentor. |
| Mentor task: detail, submit, reply | `GET /quest/mentor/tasks/{id}`, `POST …/submit`, `POST …/messages` | Verify | Wired 15 Dec. The detail (versions sent, reviews, messages) is checked on the test server; submit and reply were not called. "Submit for review" sends the text in the reply box as the note, and its first link as the link. |
| Progress: streak, solved, heatmap, Learn skills, contest results | `/quest/streak`, `/quest/practice-summary`, `/quest/submissions`, `/lp/paths`, `/quest/contests?when=past` + analysis | Done | 30 Dec: Progress → Passport shows levels done per Learn skill. "Skills to work on" was removed: nothing in the API supplies it any more, and the web has no such card. |
| Appeals list | `GET /quest/appeals` | Done | Progress → Appeals. Shows the subject, reason, status and the staff decision note. 30 Dec: `upheld` shows as Accepted. |
| Withdraw an appeal | `POST /quest/appeals/{id}/withdraw` | App to do | **Phase 4.** Button while `can_withdraw`. |
| XP, XP history, badges, prizes | ist-core `/rewards/me`, `/rewards/me/transactions`, `/rewards/me/badges`, `/rewards/grants` | Done | Same rows and wording as the web ("Daily Mini Quest completed (v1)", Award / Reversal / Correction, capped amounts). The app shows the latest 50 entries. Overview's XP and badge tiles use the same data. |
| Leaderboards | ist-core `GET /rewards/leaderboards`, `GET /rewards/leaderboards/{id}` | Done | The chips are the server's boards ("IST XP leaderboard", "Pune campus: this week"). Your row is added below the list when you're not in it. |
| Progress → Verified achievements | ist-core `GET /passport/me/achievements?status=verified&per_page=5` | Done | Same list as the web: the newest 5 verified Passport items, "issuer · verified 2 Dec 2026". Before 15 Dec the app built this list from verified levels and contest places. |
| Passport screen | ist-core `GET /passport/me`, `GET /passport/me/portfolio`, `/passport/me/profile`, `/passport/me/skills` | Done | Profile, verified skills, verified and pending achievements; contest results from Quest. "Copy link" works when the public page is on (`public_url`), otherwise it says the Passport is private. "Download PDF" opens the Passport on the web (export is off on the test server). **15 Dec, evening:** adds the profile (bio, official details, links, interests, completeness), verified and self-reported skills, and "Edit on web". **16 Dec:** "Download PDF" removed (the web has no such button); "Edit on web" replaced by in-app editing (rows below). Drafts now show too ("not sent to IST yet"). |
| Passport achievement detail | ist-core `GET /passport/me/achievements/{id}`, `GET /passport/evidence/{id}` | Done | New screen: status, dates, details, evidence (files open in the in-app viewer), reviews, history. Opened from Passport, Progress and notifications. The test student has no uploaded files, so the file viewer is checked against the mock only. 30 Dec: uses the documented shapes (evidence kind `url`, statuses `under_review` and `withdrawn`, review `reason` and `decided_at`). 31 Dec: the in-app viewer (images and PDFs, everywhere) has zoom: pinch, double tap, − / + buttons. |
| Passport: edit profile and own skills (16 Dec) | ist-core `PATCH /passport/me/profile` `{headline, bio, interests[], links{github, linkedin, website, portfolio[]}, expected_version}`; `PUT /passport/me/skills {skills:[{name, level_label}]}` | Verify | "Edit profile" sheet on the Passport (replaces "Edit on web"). Bodies copied from the web app's passport client; routes checked live with OPTIONS (PATCH / PUT exist). Tested on the mock only. Photo upload (`POST /passport/me/photo`) and portfolio links are not in the app. |
| Passport: add an achievement, proof, send to IST (16 Dec) | ist-core `GET /passport/categories`; `POST /passport/me/achievements`; `PATCH`, `DELETE …/achievements/{id}`; `POST …/{id}/evidence {kind:'url', url}`; `DELETE …/{id}/evidence/{eid}`; `POST …/{id}/submit {expected_version, declaration}`; `POST …/{id}/correction {reason}` | Verify | "Add achievement" saves a draft, then the achievement screen adds proof links, edits, withdraws the draft, sends it with the declaration, or asks for a correction on a verified one. Only the plain-form categories (11 of 18); startup, open source and award need their extra sections and stay on the web. **Proof is links only:** the app has no file picker library, so file upload (`kind:'file'`, base64, 3 MB) isn't offered. Tested on the mock only. |
| Passport: public page on / off (16 Dec) | ist-core `PUT /passport/me/portfolio {public_enabled, slug, sections, expected_version}` | Verify | "Public page" switch on the Passport; "Copy link" works once it's on. Share links (`/passport/me/shares`) and the preview are not in the app. Tested on the mock only. |
| Notifications list | `GET /notifications` | Done | Web links (`/quest/mini-quests`, `/programs`, `/passport/…`, `/quest/mentor/questions/{id}`) open the matching app screen. |
| Mark read, mark all read | `POST /notifications/{id}/read`, `/notifications/read-all` | Done | |
| Notification preferences | `GET/PUT /notifications/preferences` | App to do | **Phase 5.** No settings screen yet. |
| Learn: skills, levels, next exercise, XP | `GET /lp/paths`, `/lp/journey`, `/lp/journey/{id}`, `/lp/dashboard` | Done | **30 Dec: the Learn tab now runs on these** (before, on the retired `/quest/mastery`). Learn paths are the student's skills and their subjects are the levels. Today → Your skills and the sign-in steps use the same data. The separate Learning path screen is gone; the leaderboard and XP history are on Learn XP. Covered by tests with the real 15 Dec samples, not yet seen on a phone with live data. |
| Learn: skip an exercise, claim the comeback bonus, search and filter exercises | `POST /lp/exercise/{id}/skip`, `POST /lp/comeback/claim` | App to do | On the web. The app shows the comeback bonus and links to the web to claim it. |
| Learning path: XP history, leaderboard | `GET /lp/xp-ledger`, `/lp/leaderboard/overall`, `/lp/leaderboard/weekly` | Done | Overall and weekly with week back/forward. |
| Learning path: exercise (reading, video, PDF) | `GET /lp/exercise/{id}` | Done | Text shown as paragraphs and links; PDFs open in the in-app viewer; videos open YouTube. |
| Learning path: mark done, quiz | `POST /lp/exercise/{id}/complete`, `GET` / `POST /lp/mcq/{id}` | Verify | Wired 15 Dec. The submitted quiz view is checked on real data; mark done and quiz submit were not called on the test server (they give real XP). 30 Dec: a quiz with a pass mark can be tried again after a failed try (`passPercent`, `maxAttempts`, `canSubmit`). |
| Learning path: code exercises | `/lp/codelab/{id}` (+ run, submit, draft) | Off on mobile | Not wired: "Solve on web" opens the exercise on the web, in line with the 14 Dec no-coding-on-phone decision. |

## 9. Web vs mobile check (15 Dec, test student)

Every student route the web calls was called with the test student's login. These return data on the web and are not used by mobile yet.

**In the Quest app's scope**

| # | What the student sees on the web | Route(s) | Data for the test student | Suggested phase |
|---|---|---|---|---|
| G1 | Campus office (Support): student success manager, next check-in, my actions, IST actions, requests | `GET /support/summary`, `/support/actions/{id}`, `/support/interactions/{id}` | Sana SSM; check-in 23 Dec; 1 action due 15 Dec; 2 IST actions; 1 open request | Phase 2 ("Ask my campus office") |
| G2 | Learn XP: level, weekly XP, XP ledger, badges in progress, next exercise | `GET /lp/dashboard`, `/lp/xp-ledger` | 113 XP, Level 2 "Explorer" (13 of 150), 48 XP this week, 3 ledger entries, "Week Warrior" 3 of 7 | **Done 15 Dec** |
| G3 | Learn leaderboard (overall and weekly) | `GET /lp/leaderboard/overall`, weekly | 3 entries, own rank | **Done 15 Dec** |
| G4 | Learning path: journey, subjects, exercises (reading, MCQ, code) | `GET /lp/paths`, `/lp/journey`, `/lp/exercise/{id}`, `/lp/mcq/{id}`, `/lp/codelab/{id}` | 1 path, 3 steps; next: "Think Python: Chapters 1 and 2" | **Done 15 Dec** |
| G5 | Passport profile: headline, bio, links (GitHub, LinkedIn), interests, 80% complete | `GET /passport/me/profile` | All filled | **Done 15 Dec** |
| G6 | Passport self-reported skills | `GET /passport/me/skills` | 3 (Git & GitHub, HTML & CSS, Python) | **Done 15 Dec** |
| G7 | Passport achievement detail and "Add an achievement" | `GET /passport/me/achievements/{id}`, `POST …/achievements`, `GET /passport/categories` | 4 items, 18 categories | **Detail done 15 Dec**; adding in the app 16 Dec (Verify, links only) |
| G8 | Passport sharing and public page preview | `GET /passport/me/shares`, `/passport/me/portfolio/preview` | Empty (page off) | Public page switch done 16 Dec (Verify); share links and preview: Phase 3 |
| G9 | Notification settings by category | `GET /notifications/preferences` | 10 categories | Phase 4 |
| G10 | Calendar of deadlines and events | `GET /calendar` | 7 items (all from Build & Earn, RUN, Startup, Hardware) | Only if those modules come to mobile |
| G11 | New appeal form ("about" choices) | `POST /quest/appeals`, `about_options` in `GET /quest/appeals` | 5 choices | Phase 4 (with withdraw) |
| G12 | Push notifications device registration | `GET/POST /me/devices` | 0 devices, push off | Phase 5 |

**Other IST apps on the web home (not in Quest)**

`/home` lists 8 apps: Build & Earn (`/seasons`), RUN Business Lab (`/run`), Creator Studio, Hardware Innovation (`/hardware`), Passport, IST Quest, XP & badges, Startup Studio (`/startup`). `/programs-hub` lists 4 cross-app programmes (two Quest, one Build & Earn, one Hardware). The test student has data in all of them. They need a product decision before they go on the plan.

## 10. How to update this file

1. **When a route ships:**
   1. Call it on the test server.
   2. Save the response in `src/services/api/quest/__samples__/`.
   3. Add or adjust the type in `questDtos.ts` and the method in `questApi.ts`.
   4. Map it in the feature's `api/*.mappers.ts`.
   5. Replace the feature's `fromFixture(...)` call (it is marked `// No API yet`).
   6. Change the row here to **Done** and update the summary counts.
2. **To find the remaining placeholders:**

   ```sh
   grep -rn "No API yet\|TODO(api)\|ASSUMPTION" src
   ```
3. **After a server change**, run `npx jest` and `npx tsc --noEmit`. The tests use the saved samples, so a changed response shape shows up once the sample is refreshed.
4. **To check whether a route exists** without signing in: call it with `curl`. `istc_not_logged_in` means it exists; `rest_no_route` means it doesn't.
