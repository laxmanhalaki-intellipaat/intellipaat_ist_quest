# TesterArmy: IST Quest

Cloud end-to-end tests for the IST Quest app (`com.intellipaat.istquest`). The setup guide is
[docs/Test-Setup.md](../docs/Test-Setup.md). The JSON files here are the reviewed source; the
dashboard copy is what runs.

> **Not pushed yet.** These cases replace the MyIST (IST Campus) suites. They need a new
> TesterArmy project (or new groups) and a student credential that can sign in to the LMS.
> The MyIST test IDs no longer apply. After creating each test, add its ID to the table below.

> **Backend:** sign-in uses the real LMS login (`WP_API_URL`). Today and the other Quest
> screens read `API_URL`, which has no real server yet: release builds will show
> "Couldn't load your plan" until it exists. Run against a dev build (mock API) meanwhile.
> Tests are read-only: they tick a plan step and undo it in the same test, and mark the
> mentor note as read.

## Suites

Suites are added as each module is built (see [docs/IST_QUEST_MODULES.md](../docs/IST_QUEST_MODULES.md) §6).

| File | Group | What it checks | Test ID |
| --- | --- | --- | --- |
| [S1-app-launches](smoke/S1-app-launches.json) | Smoke | Release build starts and shows Sign in or Today. | |
| [S2-sign-in](smoke/S2-sign-in.json) | Smoke | LMS username/password sign-in reaches Today. | |
| [S3-main-tabs](smoke/S3-main-tabs.json) | Smoke | Today, Learn, Practice, Compete and Progress tabs load. | |
| [S4-account-and-logout](smoke/S4-account-and-logout.json) | Smoke | Avatar opens Account; logging out returns to Sign in. | |
| [AUTH-01-empty-sign-in](auth/AUTH-01-empty-sign-in.json) | Auth | Empty fields show errors and do not sign in. | |
| [AUTH-02-wrong-password](auth/AUTH-02-wrong-password.json) | Auth | A wrong password shows the server message inline. | |
| [AUTH-03-show-password](auth/AUTH-03-show-password.json) | Auth | The eye button reveals and hides the password. | |
| [AUTH-04-reset-in-lms](auth/AUTH-04-reset-in-lms.json) | Auth | "Reset it in the LMS" opens the browser. | |
| [AUTH-05-session-persists](auth/AUTH-05-session-persists.json) | Auth | Reopening the app goes straight to Today. | |
| [AUTH-06-onboarding](auth/AUTH-06-onboarding.json) | Auth | Fresh install shows 3 intro slides, then Sign in; they don't return. | |
| [TODAY-01-dashboard](today/TODAY-01-dashboard.json) | Today | Plan, streak, weekly goal, skills, coming up, mentor note. | |
| [TODAY-02-tick-plan-step](today/TODAY-02-tick-plan-step.json) | Today | Tick and untick a plan step; summary updates. | |
| [TODAY-03-streak-info](today/TODAY-03-streak-info.json) | Today | Streak rule from the card and the header pill. | |
| [TODAY-04-skill-opens-learn](today/TODAY-04-skill-opens-learn.json) | Today | My skills button and skill cards open Learn. | |
| [TODAY-05-mentor-note](today/TODAY-05-mentor-note.json) | Today | Mark as read; Reply opens My mentor. | |
| [TODAY-06-pull-to-refresh](today/TODAY-06-pull-to-refresh.json) | Today | Pull to refresh reloads without an error. | |
| [ACC-01-profile](account/ACC-01-profile.json) | Account | My Profile shows personal and academic details. | |
| [ACC-02-lms-links](account/ACC-02-lms-links.json) | Account | Fees, password and help open the IST LMS. | |
| [ACC-03-logout-cancel](account/ACC-03-logout-cancel.json) | Account | Cancelling Log out keeps the session. | |
| [LEARN-01-skill-tabs](learn/LEARN-01-skill-tabs.json) | Learn | Learn shows the student's skills with levels done, and the open skill's level path. Runs on mock data. | |
| [LEARN-02-level-stepper](learn/LEARN-02-level-stepper.json) | Learn | Tapping a locked level says what opens it. Runs on mock data. | |
| [LEARN-03-level-exercises](learn/LEARN-03-level-exercises.json) | Learn | The open level shows progress and its exercises by difficulty. Runs on mock data. | |
| [LEARN-04-next-exercise](learn/LEARN-04-next-exercise.json) | Learn | The next step button opens the exercise. Runs on mock data. | |
| [LEARN-05-learn-xp](learn/LEARN-05-learn-xp.json) | Learn | Learn XP shows the rank, leaderboard and XP history. Runs on mock data. | |
| [PRAC-01-for-you](practice/PRAC-01-for-you.json) | Practice | Suggested problems with reasons and the 'Pick up where you stopped' list. | |
| [PRAC-02-search-filter](practice/PRAC-02-search-filter.json) | Practice | Search, level chips, sort dropdown, empty result and 'Clear filters'. | |
| [PRAC-03-bookmarks](practice/PRAC-03-bookmarks.json) | Practice | Bookmark a problem, see it under Saved, remove it, and see the empty state. | |
| [PRAC-04-daily-quests](practice/PRAC-04-daily-quests.json) | Practice | Streak month calendar, stats and quest cards open Code Lab in quest mode. | |
| [PRAC-05-topics-assignments-submissions](practice/PRAC-05-topics-assignments-submissions.json) | Practice | The three tabs load, and a topic, an assignment and a submission open. | |
| [LAB-01-problem-and-hints](codelab/LAB-01-problem-and-hints.json) | Code Lab | Question cards, examples, limits and the hint unlock rules. | |
| [LAB-02-run-and-submit](codelab/LAB-02-run-and-submit.json) | Code Lab | Run the starter on examples, a failed submit, load the demo solution and get accepted. | |
| [LAB-03-input-language-menu](codelab/LAB-03-input-language-menu.json) | Code Lab | Custom input run, switching language, My submissions and Start over. | |
| [LAB-04-exit-and-modes](codelab/LAB-04-exit-and-modes.json) | Code Lab | Exit asks first; a mentor task shows its due date. | |
| [ASSESS-01-lists](assessments/ASSESS-01-lists.json) | Assessments | To do shows open, upcoming and locked papers; Completed lists results. | |
| [ASSESS-02-start-rules](assessments/ASSESS-02-start-rules.json) | Assessments | Start opens the rules; Start now needs the box ticked, then opens the timed paper. | |
| [ASSESS-03-answer-flag-navigate](assessments/ASSESS-03-answer-flag-navigate.json) | Assessments | Answers save, flags show in the palette, section tabs jump. | |
| [ASSESS-04-exit-resume](assessments/ASSESS-04-exit-resume.json) | Assessments | Exit asks first; coming back shows Welcome back with saved answers. | |
| [ASSESS-05-submit](assessments/ASSESS-05-submit.json) | Assessments | Finish shows counts, Submit shows the Submitted screen and Completed lists it. | |
| [ASSESS-06-view-result](assessments/ASSESS-06-view-result.json) | Assessments | Result sheet shows score, pass mark, topics, faculty note and Download. | |
| [ASSESS-07-remind-and-locked](assessments/ASSESS-07-remind-and-locked.json) | Assessments | Remind me confirms; the locked test sends you to Learn. | |
| [COMP-01-contests-tab](compete/COMP-01-contests-tab.json) | Compete | Live contest with ticking clock and open-for-registration cards. | |
| [COMP-02-register-contest](compete/COMP-02-register-contest.json) | Compete | Three-step registration sheet needs 'I agree' before Register. | |
| [COMP-03-waitlist-and-reminder](compete/COMP-03-waitlist-and-reminder.json) | Compete | Join/leave a waitlist on a full contest; set a reminder. | |
| [COMP-04-contest-room](compete/COMP-04-contest-room.json) | Compete | Join the live contest: countdown, problems, scoreboard, full standings. | |
| [COMP-05-room-open-problem](compete/COMP-05-room-open-problem.json) | Compete | A problem in the room opens Code Lab in contest mode. | |
| [COMP-06-hackathons-tab](compete/COMP-06-hackathons-tab.json) | Compete | Hackathon card; claim an outside hackathon with proof. | |
| [COMP-07-hackathon-register-team](compete/COMP-07-hackathon-register-team.json) | Compete | Register a team; submission, team and problem choice unlock. | |
| [COMP-08-hackathon-referral](compete/COMP-08-hackathon-referral.json) | Compete | Ask a programme to look at the project. | |
| [COMP-09-results-and-appeal](compete/COMP-09-results-and-appeal.json) | Compete | Provisional result problem by problem; raise an appeal. | |
| [COMP-10-final-result-and-programs](compete/COMP-10-final-result-and-programs.json) | Compete | A final result has no appeal; Programs card opens Programs. | |
| [COMP-11-teams-tab](compete/COMP-11-teams-tab.json) | Compete | Teams tab: create a practice team, then leave it. | |
| [PRGM-01-explore-programs](programs/PRGM-01-explore-programs.json) | Programs | Program cards, tags, filters and How it works on Programs. | |
| [PRGM-02-details-and-faq](programs/PRGM-02-details-and-faq.json) | Programs | Details dialog content and the FAQ accordion. | |
| [PRGM-03-apply](programs/PRGM-03-apply.json) | Programs | Apply flow shows a sent confirmation and the card becomes Applied. | |
| [PRGM-04-gsoc-dashboard](programs/PRGM-04-gsoc-dashboard.json) | Programs | My program view for Open Source Contributor. | |
| [PRGM-05-task-thread](programs/PRGM-05-task-thread.json) | Programs | Open a task thread and send a reply. | |
| [PRGM-06-icpc-selection](programs/PRGM-06-icpc-selection.json) | Programs | ICPC stages, interview booking and problems to redo. | |
| [MENT-01-mentor-overview](mentor/MENT-01-mentor-overview.json) | Mentor | Mentor head and Tasks / Questions threads. | |
| [MENT-02-ask-question](mentor/MENT-02-ask-question.json) | Mentor | Composer rejects short text and sends a question. | |
| [MENT-03-thread-reply](mentor/MENT-03-thread-reply.json) | Mentor | Reply on a task, submit it for review, reopen a solved question. | |
| [MENT-04-notifications](mentor/MENT-04-notifications.json) | Mentor | Notifications list, unread dots, open and mark all read. | |
| [PROG-01-overview](progress/PROG-01-overview.json) | Progress | Stats, activity heatmap and verified achievements show on Progress. | |
| [PROG-02-passport-tab](progress/PROG-02-passport-tab.json) | Progress | Learn skills, contributions and contest results. | |
| [PROG-03-badges](progress/PROG-03-badges.json) | Progress | Earned and locked badges with progress. | |
| [PROG-04-leaderboard-privacy](progress/PROG-04-leaderboard-privacy.json) | Progress | Scope chips, alias and hide-me choices. | |
| [PROG-05-xp-history](progress/PROG-05-xp-history.json) | Progress | Daily caps, how XP works, rewards and the XP ledger with a correction. | |
| [PROG-06-appeals](progress/PROG-06-appeals.json) | Progress | My appeals with their status. | |
| [PROG-07-passport-share](progress/PROG-07-passport-share.json) | Progress | Verified record, copy link and download. | |

## Commands

```sh
PROJECT_ID=<new IST Quest project id>
GROUP_ID=<group id>

# 1. Release APK
yarn archive:android:staging        # → build/archives/android/ISTQuest-staging-<timestamp>.apk

# 2. Upload (auto-deleted after 7 days); note the app id in the output
npx testerarmy upload-app --app-path build/archives/android/ISTQuest-staging-<timestamp>.apk \
  --project $PROJECT_ID --remove-after 604800 --json

# 3. After a test exists in the dashboard, push edits from its file
npx testerarmy tests update <testId> --json < smoke/S1-app-launches.json

# 4. Run a group and wait
npx testerarmy tests run --group $GROUP_ID --project $PROJECT_ID \
  --platform android --app-id <appId> --wait --json
```

Run Smoke on every release build and after native changes (`pod install`, Gradle, React Native upgrades).
