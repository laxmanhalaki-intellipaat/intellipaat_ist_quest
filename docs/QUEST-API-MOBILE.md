# IST Quest API: list for the mobile app

All the REST routes the `ist-quest` plugin registers, taken from the running code on 15 Dec 2026 (141 routes, counting each method). Assessment taking and mentor questions were added on 14 Dec. On 15 Dec came program writes, hackathon registration, appeals and the diagnostic quiz, then access requests, ICPC interview booking, referrals, outside-hackathon claims, the Today plan, the weekly goal and new problem fields.

- **For the student app:** 79 routes ([section 2](#2-student-routes-79)).
- **Staff-only:** 60 routes ([section 3](#3-staff-routes-60-not-for-the-student-app)).
- **Internal to the judge worker:** 2 routes ([section 4](#4-internal-routes-2-never-call-from-the-app)).

The typed client is `questApi()` in [`packages/api/src/modules/quest.ts`](../packages/api/src/modules/quest.ts). The React Native app can use it as is: every route below has a method there, and the TypeScript types are the response shapes. The **Client** column gives the method name.

## 1. Basics

**Base URL:** `https://<host>/<folder>/api/wp-json/ist/v1`. On the test server it is `https://tlms.intellipaat.com/ist/api/wp-json/ist/v1`.

**Login (ist-core, not Quest).** Every Quest route needs a logged-in user.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/login` | `{ login, password, device? }` | `{ token_type: "Bearer", access_token, expires_in, refresh_token, refresh_expires_in, user }` |
| POST | `/auth/sso` | `{ token, device? }`: the one-use token from the LMS "IST Quest" link (`istquest://sso?token=…`). Client: `auth.sso(token)` | Same as login. Errors: `istc_sso_invalid`, `istc_sso_expired`, `istc_sso_used` (401), `istc_sso_no_account` (403), `istc_sso_off` (503). See [SSO-LMS-LINK.md](SSO-LMS-LINK.md) |
| POST | `/auth/refresh` | `{ refresh_token }` | Same as login. The refresh token rotates: save the new one each time. |
| POST | `/auth/logout` | `{ refresh_token }`, or `{ all: true }` with a Bearer token | `{ ok }` |
| GET | `/me` | none | The user, their roles and their programs |
| POST | `/auth/forgot-password` | `{ login }`: username or email. Client: `auth.forgotPassword(login)` | Always `{ ok: true, message, expires_in: 900, resend_after: 60 }`, whether or not the account exists. Emails a 6-digit code that works for 15 minutes. Asking again within a minute sends nothing new. Errors: `istc_missing_fields` (400), `istc_too_many_attempts` (429: 5 per login or 20 per IP an hour) |
| POST | `/auth/reset-password` | `{ login, code, new_password, device? }`. Client: `auth.resetPassword(login, code, newPassword)` | Same as login: the user is signed in and every other session ends. Errors: `istc_reset_code_invalid` (400: wrong, used or expired code, or 5 wrong tries), `istc_weak_password` (422, the code still works), `istc_too_many_attempts` (429) |
| POST | `/auth/change-password` | `{ current_password, new_password, device? }` with a Bearer token. Client: `auth.changePassword(current, next)` | Same as login: save the new tokens. This device stays signed in, every other session ends. Errors: `istc_wrong_password` (400), `istc_same_password`, `istc_weak_password` (422), `istc_too_many_attempts` (429: 5 wrong current passwords in 15 minutes) |

- Send `Authorization: Bearer <access_token>` on every call.
- The access token lasts 1 hour and the refresh token 30 days.
- A 401 with code `istc_token_expired`, `istc_token_invalid`, `istc_token_revoked` or `istc_not_logged_in` means: refresh once, then retry.
- **New password rules:** at least 8 characters, at least one letter and one number, no space at the start or end, not the username or email. Show the `message` of `istc_weak_password` as it is.
- **Password emails:** the reset code and a "password was changed" notice go to the account email. These change the IST password only; the LMS password stays the same.
- `istc_refresh_rotated` on refresh means another device or tab already used that refresh token. `createClient` in `packages/api/src/client.ts` already handles all of this.

**Who may use Quest.** Call `GET /quest/access` first. If `allowed` is false, show its `message` and hide Quest. Every other student route answers 403 when the student has no access:

- `qst_no_access`: their class is not in the Quest pilot.
- `qst_not_student`: they are not a student.

**Errors** use the WordPress shape: `{ "code": "qst_…", "message": "…", "data": { "status": 422 } }`. Show `message` to the user. Common codes:

| Status | Code | Meaning |
|---|---|---|
| 401 | `istc_not_logged_in`, `istc_token_*` | Log in or refresh |
| 403 | `qst_no_access`, `qst_not_student`, `qst_custom_disabled` | Not allowed |
| 404 | `qst_not_found` | Not found, or not visible to this student |
| 409 | `qst_conflict` | Stale `revision` (drafts, teams). Reload, then retry. |
| 422 | `qst_bad_runtime`, `qst_bad_code`, `qst_idempotency_key`, … | Bad input |
| 429 | `qst_rate_limited` | Too many runs or submissions this minute (limits are set by admin) |

**Conventions**

- **Dates:** ISO 8601 in UTC (`2026-12-14T04:30:00+00:00`). Show them in India time (Asia/Kolkata).
  - Many answers carry `server_time`. Use it, not the phone's clock, for countdowns (contests, deadlines).
- **Paged lists** return `{ items, total, page, per_page }`. Pass `page` (from 1) and `per_page` (default 20, max 100).
- **Context:** a problem can be opened in a context: `practice` (default), `assignment`, `contest`, `upsolve` or `mini_quest`.
  - Pass `context_type` + `context_id` on the problem, draft, run and submit calls when the student came from an assignment, contest or mini quest.
  - The context controls the deadline, hints, custom input and allowed languages.
- **Runs and submissions are judged asynchronously.** POST returns at once with status `queued`. Then poll the GET route every 1–2 s, slowing down after about 10 s:
  - a run is finished when its status is `done` or `error`;
  - a submission is finished when its status is `judged`, `error` or `cancelled`.

## 2. Student routes (79)

Permission: logged in, and `GET /quest/access` says allowed. `/quest/access` and `/quest/access/request` need only a student login.

### Home and profile

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/access` | `access()` | none | `QuestAccess { allowed, reason, message, staff }` |
| GET | `/quest/me` | `me()` | none | `QuestMe { user_id, programs[], college, profile, is_icpc }` |
| PUT | `/quest/me/profile` | `updateProfile()` | `{ display_alias?, public_opt_out? }` | `{ ok: true }` |
| GET | `/quest/access/request` | `accessRequest()` | none | `{ request, access, can_request, can_request_again_at, server_time }`: for the "Access blocked" screen |
| POST | `/quest/access/request` | `requestAccess()` | `{ note? }` (up to 1,000 characters) | `{ request, replayed }`: 201 new, 200 while one is pending |
| GET | `/quest/home` | `home()` | none | `QuestHome { metrics, streak, assignments[], mini_quests[], contests[], is_icpc, weekly_goal, server_time }`: the Today screen in one call |
| GET | `/quest/plan/today` | `todayPlan()` | none | `QuestTodayPlan { date, steps[], done, total, minutes_left, server_time }` |
| PUT | `/quest/plan/today/{key}` | `tickPlanStep()` | `{ done: true\|false }` | The whole `QuestTodayPlan`. `404 qst_unknown_step` for a key not in today's plan |
| GET | `/quest/streak` | `streak()` | none | `QuestStreak { current, longest, today, qualified_today, calendar[] }` |

- **Asking for access:** a student Quest refuses asks the campus office to turn it on. Staff with Quest settings rights for the campus are notified and approve or decline in wp-admin → IST Quest → Account and access → Access requests; the student is notified. One pending request at a time; after a decline the student can ask again in 7 days (`409 qst_recently_declined` with `data.can_request_again_at`). `409 qst_already_allowed` when Quest is already open to them.
- **Weekly goal:** `weekly_goal { done, target, unit: "problems", week, week_starts_at, week_ends_at, note }` counts problems first solved this ISO week (Monday to Sunday, India time). The target is the Quest setting "Weekly goal (problems)", default 5; `weekly_goal` is null when staff set it to 0.
- **Today plan:** 3–5 steps built once a day (India date) from the open mini quest, the assignment due next, an unread mentor reply, a practice problem for the skill most behind, an open assessment and the weekly-goal gap. Step `key`s stay the same all day. `auto_done` steps are done because the underlying thing is done; an untick cannot undo them, so disable their checkbox. `target.route` is a website path; map `target.type` and `id` to the app's own screens.

### Practice (Code Lab)

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/runtimes` | `runtimes()` | none | `{ items: QuestRuntime[] }`: languages |
| GET | `/quest/problems` | `problems()` | query `page, per_page, search, difficulty (easy/medium/hard), status (solved/attempted/unsolved), tag, runtime, bookmarked, skill (a path id from /lp/paths), sort (oldest/easiest/hardest/title; default newest)` | Paged `QuestProblemListItem`, each with `skill { id, title }`, `level` and `est_minutes` (from difficulty: easy 15, medium 30, hard 45) |
| GET | `/quest/problems/{ref}` | `problem()` | `ref` = id or slug; query `context_type?, context_id?` | `QuestProblem`: statement, samples, languages with starter code, hints, context, status |
| POST | `/quest/problems/{id}/bookmark` | `bookmark(id, true)` | none | `{ bookmarked: true }` |
| DELETE | `/quest/problems/{id}/bookmark` | `bookmark(id, false)` | none | `{ bookmarked: false }` |
| GET | `/quest/drafts` | `draft()` | query `problem_id, runtime, context_type?, context_id?` | `QuestDraft { code, revision, saved_at, is_starter }` (the starter code when nothing is saved yet) |
| PUT | `/quest/drafts` | `saveDraft()` | `{ problem_id, runtime, code, revision, context_type?, context_id? }`: send the `revision` you last got (0 for the first save) | `{ revision, saved_at }`. 409 if another device saved first |
| POST | `/quest/runs` | `run()` | `{ problem_id, runtime, code, custom_input?, context_type?, context_id? }` | 201 `{ id, status: "queued" }`. Runs against samples, or custom input; never graded |
| GET | `/quest/runs/{id}` | `runResult()` | none | `QuestRun { status, verdict, compile_output, cases[] }`: poll until `done` or `error` |
| POST | `/quest/submissions` | `submit()` | `{ problem_id, runtime, code, idempotency_key, context_type?, context_id? }`. `idempotency_key` is 8–80 characters, new for each submit; reuse it only when retrying the same submit after a network error | `QuestSubmission` (status `queued`). A retry returns the same submission with `replayed: true` |
| GET | `/quest/submissions` | `submissions()` | query `problem_id?, context_type?, context_id?, verdict?, page, per_page` | Paged `QuestSubmission` (own only) |
| GET | `/quest/submissions/{id}` | `submission()` | none | `QuestSubmission` with `code`: poll until `judged` (own or own team's) |
| GET | `/quest/practice-summary` | `practiceSummary()` | none | `QuestMetrics { unique_solved, attempted, submissions, first_attempt_accuracy, by_difficulty, active_days_30, … }` |
| GET | `/quest/topics` | `topics()` | none | `{ items: QuestTopic[] }`: `sets_total`, `problems_total`, `solved` |
| GET | `/quest/topics/{id}` | `topic()` | none | `QuestTopic` with `sets[]` |
| GET | `/quest/topics/{id}/sets/{setId}` | `topicSet()` | none | The set with its `topic` and `problems[]` (`QuestProblemListItem`) |
| GET | `/quest/assignments` | `assignments()` | none | `{ items: QuestAssignment[] }`: problems set by faculty, with progress |
| GET | `/quest/assignments/{id}` | `assignment()` | none | `QuestAssignment` with `problems[]` and `progress` |

- **Languages that can run:** while the server runs code on the LMS compiler (16 Dec 2026), only C, C++ and Python 3 run. Run or Submit in another language answers `422 qst_runtime_unavailable`, and its `message` names the languages that work. Show that message, or offer only those languages. Results come back on the same polling routes; most runs finish within a few seconds.

### Contests, teams, ICPC

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/contests` | `contests()` | query `when?` = `upcoming` or `past` | `{ items: QuestContest[], server_time }` |
| GET | `/quest/contests/{id}` | `contest()` | none | `QuestContest` with `phase`, `registration`, `can_register`, `problems[]` (empty until it starts; then shown to registered students, and to everyone once it has ended) |
| POST | `/quest/contests/{id}/register` | `registerContest()` | `{ accept_rules: true, team_id? }` (`team_id` for team contests) | `QuestRegistration` |
| POST | `/quest/contests/{id}/withdraw` | `withdrawContest()` | none | `{ ok: true }` |
| GET | `/quest/contests/{id}/scoreboard` | `scoreboard()` | none | `QuestScoreboard { state, frozen, phase, labels[], rows[] }` |
| GET | `/quest/contests/{id}/analysis` | `analysis()` | none | `QuestContestAnalysis`: own result, per-problem history, upsolve tasks |
| GET | `/quest/teams` | `teams()` | none | `{ teams: QuestTeam[], invites: QuestTeamInvite[] }` |
| POST | `/quest/teams` | `createTeam()` | `{ name, context_type: contest/icpc/hackathon/general, context_id? }` | `QuestTeam`. A hackathon team takes its sizes from the hackathon and can be formed only while registration is open (else 422 `qst_bad_hackathon`) |
| GET | `/quest/teams/{id}` | `team()` | none | `QuestTeam` |
| POST | `/quest/teams/{id}/invite` | `inviteToTeam()` | `{ user }`: user id, login or email (captain only) | `{ id, user_id, name }` |
| POST | `/quest/teams/{id}/lock` | `lockTeam()` | none (captain only) | `QuestTeam` |
| POST | `/quest/teams/{id}/leave` | `leaveTeam()` | none | `{ ok: true }` |
| POST | `/quest/team-invites/{id}/accept`, `/decline` | `respondInvite()` | none | `{ status, team? }` |
| GET | `/quest/icpc` | `icpc()` | none | `QuestIcpcDashboard { is_icpc_student, metrics, cohorts[], teams[], contests[], upsolve[], official_competitions[] }` |
| GET | `/quest/icpc/cohorts/{id}/interview` | `interview()` | none | `QuestInterviewView { cohort, stage, slots[], my_booking, can_book, blockers[], change_cutoff_hours }` |
| POST | `/quest/icpc/cohorts/{id}/interview` | `bookInterview()` | `{ slot }` | `{ booking, moved, replayed }`: 201 new; 200 when moving to another slot or re-sending the same one |
| DELETE | `/quest/icpc/cohorts/{id}/interview` | `cancelInterview()` | query `reason?` | `{ booking, cancelled: true, replayed }` |
| POST | `/quest/icpc/cohorts/{id}/apply` | `applyCohort()` | `{ answers: { <question key>: text } }` | `{ id, status, replayed }`. Older ICPC-only route; `applyProgram()` works for every program type |

### Hackathons and appeals

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/hackathons/{id or slug}` | `hackathon()` | none | `QuestHackathonDetail`: the list item plus description, rules, `tracks[]`, `statements[]` (published and closed, with `versions[]`), `rounds[]` (with `my_submission`, `my_result`), full `registration`, `my_team`, `awards[]`, `can_register`, `register_blockers[] { code, message }`, `can_withdraw` |
| POST | `/quest/hackathons/{id or slug}/register` | `registerHackathon()` | `{ accept_rules: true, team_id?, statement_id? }` | `{ registration, replayed }`: 201 new, 200 replay |
| POST | `/quest/hackathons/{id or slug}/withdraw` | `withdrawHackathon()` | none | `{ ok, registration }`. Only before `starts_at` |
| POST | `/quest/contests/{id}/appeals` | `appealContest()` | `{ about: score\|verdict\|problem\|ruling\|other, text }` | `{ appeal, reopened }`: 201 new, 200 when a withdrawn appeal is reopened |
| GET | `/quest/appeals` | `appeals()` | none | `{ items: QuestAppeal[], about_options[] { key, label }, server_time }`: all my appeals (contests, assessments, integrity decisions, …), newest first |
| POST | `/quest/appeals/{id}/withdraw` | `withdrawAppeal()` | none | `{ appeal }`. Only while `open` |

- **ICPC interview:** for students whose application is submitted, in screening or shortlisted, while the cohort's interview stage is open and no earlier stage failed them. `blockers[]` says why booking is not possible. Booking, moving and cancelling close 12 hours before the slot (`409 qst_too_late`); such slots drop out of the list. `409 qst_slot_full` when the last seat went. The meeting link or room appears only in `my_booking`. The student and the interviewer are notified, and the booking shows on the student's calendar.

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/hackathons/{id or slug}/referrals` | `referrals()` | none | `{ hackathon, my_referrals[], program_options[], program_free_text, can_request, request_blockers[] }` |
| POST | `/quest/hackathons/{id or slug}/referrals` | `requestReferral()` | `{ program, note?, project_title? }`: `program` from `program_options` or free text up to 200 characters | `{ referral, replayed }`: 201 new, 200 when the team already has one open |
| GET | `/quest/hackathon-claims` | `hackathonClaims()` | none | `{ items: QuestHackathonClaim[], open_count, open_max, server_time }` |
| POST | `/quest/hackathon-claims` | `claimHackathon()` | `{ name, result, proof_url, organiser?, event_url?, event_date?, team_name? }` | `{ claim, existing }`: 201 new, 200 for the same name and date |

- **Referrals** are for registered participants only (`403 qst_not_registered`); teammates share one open request. Staff handle them in wp-admin → Compete → Startup referrals, and the student is told when the status changes.
- **Outside-hackathon claims** go to Passport once staff verify them (wp-admin → Compete → External events). `proof_url` must be a public https link (`422 qst_bad_proof_url`); `event_date` is YYYY-MM-DD and not in the future. At most 20 open claims (`409 qst_too_many_claims`). A rejected claim can be sent again; `rejection_reason` says why.
- **Write limit** for access requests, interviews, referrals and claims: 10 a minute (`429 qst_rate_limited`).
- **Hackathon teams** (when `team_min` > 1): `createTeam({ context_type: 'hackathon', context_id })`, invite, the invitee accepts, the captain locks it, then the captain registers with `team_id`. `register_blockers` says what is missing (`team_required`, `captain_only`, `team_not_locked`, `team_size`, `cross_campus`, `member_not_eligible`, `roster_conflict`, `registration_closed`, …). Members are notified.
- **Register errors:** `409 qst_registration_not_open`, `qst_registration_closed`, `qst_already_registered`, `qst_team_not_locked`, `qst_roster_conflict`, `qst_statement_full`; `422 qst_rules_required`, `qst_bad_statement`, `qst_team_required`, `qst_wrong_team`, `qst_team_size`, `qst_cross_campus`, `qst_member_not_eligible`; `403 qst_not_eligible`, `qst_captain_only`.
- **Appeals:** one per contest. Only for a student who took part (alone or in a team), after the contest ends: provisional results any time, final results until 7 days after they were finalised. Errors: `403 qst_not_participant`, `409 qst_not_ended`, `qst_appeal_window_closed`, `qst_appeal_exists` (the existing appeal is in `data.appeal`), `422 qst_bad_about`, `qst_empty_text`. Staff decide in wp-admin → IST Quest → Progress → Appeals, and the student is notified.

### Mini Quests (daily and weekly quests)

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/mini-quests` | `miniQuests()` | none | `{ items: QuestMiniQuest[], server_time }`. Each has `xp`: what published reward rules would pay on completion, or null |
| GET | `/quest/mini-quests/{id}` | `miniQuest()` | `id` = occurrence id | `QuestMiniQuest` with `problems[]` |

### Skill levels and the diagnostic quiz

> **Retired (30 Dec 2026).** The two GET routes only answer empty and the POST is gone. The app uses Learn (`/lp/*`) instead.

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/mastery` | `mastery()` | none | `{ skills: QuestSkill[], server_time }`: each skill's levels, target, next level's topics and steps, and `suggested_level` from the latest diagnostic (null if none). Each `focus.topics[]` item has `practice_problem_id` (an unsolved problem for "Practise this topic", or null) and `problem_ids[]` (up to 5) |
| GET | `/quest/diagnostic` | `diagnostic()` | none | `{ diagnostic: QuestDiagnostic \| null, results: QuestDiagnosticSuggestion[], server_time }`. `diagnostic` has `can_start`, `blocked_reason` and my `attempt`; `results` is the latest suggestion per skill |
| POST | `/quest/diagnostic` | `startDiagnostic()` | `{ access_code? }` | The same paper as `startAttempt()` (201 new, 200 resumed), plus `skill_id` and `level` on each question. Then use `saveAnswers()` and `submitAttempt()` with its `attempt_id` |

- **"Find my level":** submitting a diagnostic attempt adds `diagnostic { released, partial, suggestions[] }` to the submit response. Per skill, a level is passed at 60% of its marks; the suggestion is the highest level with every level below it passed (minimum 1). It is a suggestion only: no level is verified and no target changes.
- **Errors:** `404 qst_no_diagnostic` when staff have not opened a diagnostic for the student; then the normal start errors.
- **Visibility:** suggestions follow the paper's result setting. A diagnostic also appears in `/quest/assessments` with `purpose: "diagnostic"`; filter it out there if the app shows it separately.

### Programs (GSoC, ICPC, hackathon cohorts)

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/programs` | `programs()` | none | `{ items: QuestStudentProgram[], server_time }`: ICPC, GSoC and hackathon cohorts, own application, mentor |
| GET | `/quest/programs/{id}` | `program()` | none | `QuestProgramDetail`: the list item plus `questions[]`, `stages[]`, `can_apply`, `teams`, `application` (with `answers`), `is_mentee`, `milestones[]`, `can_report`, `report_weeks[]`, `weekly_reports[]`, `reviews[]` (shared ones only), `can_add_pull_request`, `pull_requests[]` |
| POST | `/quest/programs/{id}/apply` | `applyProgram()` | `{ answers, team_id? }`: `answers` keyed by question index (`{"0": "…"}`) or a list in order; every question needs an answer. `team_id` for team cohorts | `{ application, replayed }`: 201 new, 200 replay |
| POST | `/quest/programs/{id}/reports` | `submitWeeklyReport()` | `{ week?, done, next, blockers?, hours? }`; `week` like `2026-W51`, default this week | `{ report }`: 201 new, 200 edit of the same week |
| POST | `/quest/programs/{id}/pull-requests` | `addPullRequest()` | `{ url, title? }`: `https://github.com/<owner>/<repo>/pull/<n>` | `{ pull_request, existing }`: 201 new (`source: manual`, `verification: pending`), 200 when already mine |
| POST | `/quest/mentor/reviews/{id}/response` | `respondToReview()` | `{ response: acknowledged\|responded\|disputed, text? }`; `text` needed for responded and disputed | `{ review }` |

- **Weekly reports** are for mentees only (an active mentor or a selected application). Weeks are ISO weeks in India time: this week and up to 4 before, inside the cohort dates. A report is due by the end of the Monday after its week; a first submission after that is `late`. It can be edited until the mentor marks it `reviewed`. Use `report_weeks` for the week picker. The mentor is notified.
- **Pull requests** (GSoC only) are verified by the mentor in wp-admin. A PR another student already added answers `409 qst_pr_taken`.
- **Review answers** can be changed while the review is `shared`, and lock once it is `resolved`. The mentor is notified.
- **Errors:** `404 qst_not_found` (a cohort not open to the student, or another student's review), `409 qst_closed` (applications closed), `422 qst_missing_answers`, `qst_team_required`, `403 qst_not_mentee`, `422 qst_bad_week`, `qst_future_week`, `qst_week_too_old`, `409 qst_report_locked`, `422 qst_bad_pr_url`, `qst_not_gsoc`, `qst_empty_text`, `409 qst_review_resolved`. Writes are limited to 10 a minute (`429 qst_rate_limited`).
- **Hackathons:** `GET /quest/hackathons` lists them: `{ items: QuestStudentHackathon[], server_time }`. Detail and registration are under "Hackathons and appeals" above.

### Assessments (list, take, result)

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/assessments` | `assessments()` | none | `{ items: QuestStudentAssessment[], server_time }`: window, attempts, released `result` with `attempt_id`, `pass_mark` (%), `by_topic[] { topic, score, max }` and `faculty_note` |
| POST | `/quest/assessments/{id}/attempts` | `startAttempt()` | `id` = the item id from the list; body `{ access_code? }` | `QuestAttemptPaper`: 201 for a new attempt, 200 with `resumed: true` for the open one. No answer keys or explanations |
| GET | `/quest/assessments/attempts/{attempt_id}` | `attempt()` | none | `QuestAttemptPaper` in any state, with the saved `answers` (resume after an app restart) |
| PUT | `/quest/assessments/attempts/{attempt_id}/answers` | `saveAnswers()` | `{ answers: { <question id>: value } }`, partial is fine. mcq_single: `"b"`; mcq_multi: `["a","c"]`; numeric: number or string; short_text / descriptive: text; `null`, `""` or `[]` clears | `{ attempt_id, saved, revisions, saved_at, ends_at, server_time }`. One bad answer saves nothing (422 `qst_bad_answer`) |
| POST | `/quest/assessments/attempts/{attempt_id}/submit` | `submitAttempt()` | optional `{ answers }`, saved first | `{ attempt_id, state, submitted_at, released, result, server_time }`. Calling it twice is safe |

- **Starting:**
  - Allowed while the window is open: `opens_at` ≤ now < `closes_at`.
  - With a late-join limit, also only up to `opens_at` + `late_join_minutes`.
  - Errors: `403 qst_not_open` (with `opens_at`), `403 qst_closed`, `403 qst_access_code`, `409 qst_no_attempts_left` and `409 qst_cooldown` (with `retry_at`).
- **Time:**
  - `ends_at` = start + duration, but never later than `closes_at`.
  - Saves and submits are accepted for 30 seconds after `ends_at`. After that the server submits the saved answers itself (on the next call or the hourly cron), and saves get `409 qst_attempt_closed`.
  - Show the timer from `server_time`, not the phone's clock.
- **Question types:**
  - Coding, debugging, SQL, file, viva and practical questions cannot be answered from the app (422). Staff mark them in wp-admin.
  - While any answer waits for marks, the state stays `submitted` and `result_state` is `pending`.
- **Saves** are limited to 60 a minute.

### My mentor

| Method | Path | Client | Params / body | Returns |
|---|---|---|---|---|
| GET | `/quest/mentor` | `mentor()` | none | `QuestMentorView { mentor, tasks[], questions[], assignments[], server_time }`. Each question has `context` (`task`, `milestone`, `general`, …), `context_id`, `messages` (a count) and `unread` |
| GET | `/quest/mentor/questions/{id}` | `mentorQuestion()` | none | `QuestMentorThread`: the list item plus `messages[] { id, body, at, mine, author }` (oldest first) and `message_count` |
| POST | `/quest/mentor/questions` | `askMentor()` | `{ subject?, body, context: task\|milestone\|general, context_id? }` | `QuestMentorThread`. 201 for a new thread. A task has one thread: asking about it again adds to that thread and answers 200 |
| POST | `/quest/mentor/questions/{id}/messages` | `replyMentor()` | `{ body }` | `QuestMentorThread` (201) |
| POST | `/quest/mentor/questions/{id}/read` | `markMentorRead()` | none | `{ ok, id, last_read_message_id, unread: false, server_time }` |
| POST | `/quest/mentor/questions/{id}/resolve`, `/reopen` | `setMentorQuestionStatus()` | none | `QuestMentorThread` |
| GET | `/quest/mentor/tasks/{id}` | `mentorTask()` | none | `QuestMentorTaskDetail`: the task plus `milestone_id`, `can_submit`, `submissions[]` (newest first), `thread_id`, `unread` and `messages[]` |
| POST | `/quest/mentor/tasks/{id}/submit` | `submitMentorTask()` | `{ note?, link? }`, at least one; `link` must be a public http(s) URL | `QuestMentorTaskDetail` (201). Each resubmit after "changes requested" is a new version |
| POST | `/quest/mentor/tasks/{id}/messages` | `replyMentorTask()` | `{ body }` | `QuestMentorTaskDetail` (201) |

- **Messages:**
  - Plain text, up to 5,000 characters. Tags are stripped and newlines are kept.
  - A message sets the thread to "waiting for mentor", with a reply due in 48 hours, and notifies the mentor.
- **Limits:** 10 writes a minute.
- **Errors:**
  - `422 qst_no_mentor`: a general question from a student with no mentor.
  - `422 qst_bad_context`, `qst_empty_body`, `qst_body_too_long`, `qst_bad_link`, `qst_empty_submission`.
  - `409 qst_thread_closed`: staff closed the thread.
  - `409 qst_bad_status`: the task cannot be submitted in its current status.
  - `404` for a thread or task that is not the student's.
- **Mentor replies** come from wp-admin → IST Quest → My mentor → Threads → Reply. The student gets a notification that opens `/quest/mentor/questions/{id}`.

**Not built yet (no student API):** hackathon round submissions from the app. See [QUEST-API-REQUESTS-STATUS.md](QUEST-API-REQUESTS-STATUS.md) for every item the app team asked for.

**Not in ist-quest:** the LearnPath "Learn" content (`/lp/*`) is in the `ist-legacy` plugin. Notifications, the calendar, push registration and `/me` are in `ist-core` (client `coreApi()`), including these for the app:
- `GET /me` → `profile` (`StudentProfile`): date of birth, gender, phone, address, blood group, `guardians[]`, `emergency_contact`. Read only; staff fill it in wp-admin → IST → Student profiles. Phone and guardians fall back to the old IST student records. Null for non-students.
- `GET /me/account` → `AccountSummary { fee_due { amount, currency: "INR", due_date } | null, dues_count, open_tickets, password_changed_at }`, client `account()`. `amount` is in rupees, still owed on pending dues; `password_changed_at` is null until the first change after this update.
- `POST /me/github/connect { return_url: "istquest://github" }`, client `githubConnectApp()`: after GitHub the server opens `istquest://github?github=connected` (or `?github=<error code>`). Only allow-listed app schemes are accepted (default `istquest`; set `IST_APP_URL_SCHEMES` on the server to change it); anything else is `400 istc_github_return_url`. `return_path` for the website works as before.

## 3. Staff routes (60): not for the student app

These are for faculty and admins. Permission: a staff role with the matching Quest capability, limited to their campus or batch scope. They are listed here so nobody calls them from the student app by mistake. They are under `questApi().staff.*`.

| Area | Routes |
|---|---|
| Overview and settings | `GET /staff/quest/overview`; `GET`, `PUT /staff/quest/settings`; `GET`, `PUT /staff/quest/access`; `GET /staff/quest/runtimes`; `PUT /staff/quest/runtimes/{code}`; `GET /staff/quest/judge/health`; `POST /staff/quest/judge/jobs/{id}/requeue` |
| Problems and versions | `GET`, `POST /staff/quest/problems`; `GET /staff/quest/review-queue`; `GET`, `PUT /staff/quest/problems/{id}`; `POST /staff/quest/problems/{id}/versions`; `GET`, `PUT /staff/quest/versions/{id}`; `PUT /staff/quest/versions/{id}/runtimes`, `/tests`, `/hints`; `POST /staff/quest/versions/{id}/submit-review`, `/validate`, `/review`, `/publish` |
| Problem sets and assignments | `GET`, `POST /staff/quest/problem-sets`; `GET`, `POST /staff/quest/assignments`; `GET`, `PUT /staff/quest/assignments/{id}`; `GET /staff/quest/assignments/{id}/progress`; `POST /staff/quest/assignments/{id}/extensions` |
| Submissions | `GET /staff/quest/submissions` (query `user_id` required); `GET /staff/quest/submissions/{id}` |
| Contests | `GET`, `POST /staff/quest/contests`; `GET`, `PUT /staff/quest/contests/{id}`; `POST /staff/quest/contests/{id}/publish`, `/cancel`, `/finalize`, `/extensions`, `/upsolve`; `GET /staff/quest/contests/{id}/scoreboard` |
| ICPC | `GET`, `POST /staff/quest/icpc/cohorts`; `GET`, `PUT /staff/quest/icpc/cohorts/{id}`; `PUT /staff/quest/icpc/cohorts/{id}/stages`; `POST /staff/quest/icpc/cohorts/{id}/applications/{app}/screening`, `/decide`; `POST /staff/quest/icpc/cohorts/{id}/mentors`; `GET`, `POST /staff/quest/icpc/competitions`; `PUT /staff/quest/icpc/competitions/{id}` |
| Mini Quests | `GET`, `POST /staff/quest/mini-quests`; `GET /staff/quest/mini-quests/{id}`; `POST /staff/quest/mini-quests/{id}/publish`, `/status` |

## 4. Internal routes (2): never call from the app

`POST /quest/internal/judge/lease` and `POST /quest/internal/judge/result` are for the judge worker on the judge box (`backend/judge/worker.php`). They need the `X-Quest-Worker-Token` header (the judge key), not a user login.
