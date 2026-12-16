# TesterArmy Setup Guide for React Native Projects

How to copy this project's TesterArmy setup to another React Native app, including how to give the CLI your TesterArmy credentials and how to give tests the app's test-user credentials.

## Overview

TesterArmy runs your real release build (Android `.apk` or iOS Simulator `.app`) in the cloud, and an AI agent follows plain-language test steps on it.

The setup has four parts:

1. **TesterArmy account + API key**: lets the CLI on your machine (or CI) talk to your TesterArmy workspace.
2. **A TesterArmy project** with **groups** (Smoke, Auth, Catalog …) and **saved credentials** for the app's test user. Passwords live only in TesterArmy.
3. **A `testerarmy/` folder in the repo**: one JSON file per test plus a README that maps each file to its dashboard ID. The dashboard copy is what runs; the JSON is the reviewed source.
4. **A release build** uploaded with `upload-app`, then a run of a group against that build's `appId`.

It sits on top of Jest, not instead of it. Jest mocks native code, while TesterArmy catches missing native components, broken native upgrades, permissions, video, PDFs and downloads on a real OS.

## Prerequisites

| # | Item | Notes |
| --- | --- | --- |
| 1 | TesterArmy account | Sign up on the TesterArmy dashboard; one workspace can hold many projects. |
| 2 | Node.js 18+ | The CLI runs through `npx testerarmy`, so there's no global install (which needs admin rights). `ta` is the same CLI if installed globally. |
| 3 | Writable `~/.config` | The CLI saves its sign-in to `~/.config/testerarmy/config.json`. If `~/.config` is owned by root, sign-in fails: run `sudo chown -R $USER:staff ~/.config`. |
| 4 | Android release APK | `cd android && ./gradlew assembleRelease`. Debug builds load JS from Metro on your laptop, which the cloud can't reach. |
| 5 | iOS Simulator release build (optional) | `xcodebuild ... -configuration Release -sdk iphonesimulator`; upload the `.app` (or a zip of it). |
| 6 | Test user account | A real account on the backend the build uses (staging preferred), with stable data (enrolments, orders etc.) that tests can rely on. |
| 7 | Cloud-usable sign-in | Email/password works. Google/Apple/OTP sign-in usually can't be automated, so make sure the app has an email path the agent can use. |

## Folder structure

One folder at the repo root, one sub-folder per group, one JSON file per test. No secrets ever go in this folder.

```
<repo>/
  testerarmy/
    README.md            # IDs (project, groups, tests, credentials) + run commands
    SETUP-GUIDE.md       # this file
    smoke/
      S1-app-launches.json
      S4-sign-in-email.json
    auth/
      TC-AUTH-002.json
    catalog/
      TC-COURSE-004.json
    ...
  docs/
    TESTERARMY-PLAN.md   # optional: prerequisites, journeys, rollout
```

| File | What it holds |
| --- | --- |
| `testerarmy/README.md` | Tables of names → IDs: workspace, project ID, each group ID, each test (file link + test ID), each credential (label + kind + credential ID). Plus the build/upload/run commands. |
| `testerarmy/<group>/<test>.json` | The exact payload sent to `tests create` / `tests update`: title, description, platform, steps. |
| `docs/TESTERARMY-PLAN.md` | Optional planning doc: why, prerequisites checklist, journeys per group, rollout phases. |

The dashboard copy is what runs. After editing a JSON file, push it with `npx testerarmy tests update <testId> --json < file.json`.

## TesterArmy credentials (your account / API key)

The CLI needs to know which TesterArmy workspace it acts on. Pick one of three ways: on a laptop use option A, in CI use option C.

### Option A: interactive sign-in (recommended on your machine)

```sh
npx testerarmy auth          # opens the browser, you sign in, CLI saves the key
npx testerarmy status --json # check: shows your workspace
```

The key is saved in `~/.config/testerarmy/config.json` on that machine only. It's not in the repo, so every developer signs in once on their own machine. Sign out with `npx testerarmy logout`.

### Option B: paste an API key

Create an API key in the TesterArmy dashboard (workspace settings → API keys; check the exact menu in your dashboard), then:

```sh
read -rs "TA_KEY?TesterArmy API key: "; echo   # zsh; typed key is hidden, not in history
npx testerarmy auth --api-key "$TA_KEY"
unset TA_KEY
npx testerarmy status --json
```

In bash use `read -rsp "TesterArmy API key: " TA_KEY`. Never paste the key straight into a command line, because it lands in your shell history.

### Option C: environment variable (CI, or one-off use)

The CLI reads `TESTERARMY_API_KEY` automatically, so nothing is saved to disk:

```sh
export TESTERARMY_API_KEY=...   # in CI this comes from a secret, never from the repo
npx testerarmy status --json
```

GitHub Actions example:

```yaml
- name: Run TesterArmy smoke
  env:
    TESTERARMY_API_KEY: ${{ secrets.TESTERARMY_API_KEY }}
  run: |
    APP_ID=$(npx testerarmy upload-app --app-path android/app/build/outputs/apk/release/app-release.apk \
      --project $TA_PROJECT_ID --remove-after 604800 --json | jq -r '.id')
    npx testerarmy tests run --group $TA_SMOKE_GROUP_ID --project $TA_PROJECT_ID \
      --platform android --app-id "$APP_ID" --wait --json
```

Add the key under the repo's **Settings → Secrets and variables → Actions → New repository secret**, named `TESTERARMY_API_KEY`. Project and group IDs aren't secret, so plain variables are fine. Check the `upload-app` JSON output once to confirm which field holds the app ID before relying on `.id`.

### Rules

- Never commit `~/.config/testerarmy/config.json`, a `.env` with the key, or the key in any script.
- Use one key per person or per CI pipeline, so one can be revoked without breaking others.
- `--api-key` and `TESTERARMY_API_KEY` override the saved sign-in, which helps when another project uses a different workspace.

## App user credentials (the test account that signs in)

The app's test-user email and password are saved once in the TesterArmy project as a **credential**. Tests only reference its ID in a `login` step. The password never appears in JSON, the README, step text or shell history.

### Step 1: create the credential (once per project)

Type the email and password at hidden prompts, then pipe them to the CLI:

```sh
PROJECT_ID=<your project id>

read -r  "TA_USER?Test user email: "
read -rs "TA_PASS?Test user password: "; echo

jq -n --arg u "$TA_USER" --arg p "$TA_PASS" \
  '{kind:"login", label:"Staging learner (email sign-in)", username:$u, password:$p}' \
| npx testerarmy projects credentials-create "$PROJECT_ID" --json

unset TA_USER TA_PASS
```

- `kind`: `login` for username/password. Use `inbox` (`{"kind":"inbox","label":"Signup inbox"}`) when a test must receive an email, such as an OTP or verification link.
- `label`: a human name shown in the dashboard. Say which backend and role it's for.
- `username`: whatever the app's sign-in field expects (email, phone, user ID).
- No `jq`? Use the dashboard instead: project → Credentials → add, same fields.

The command prints JSON with the new credential's `id`. Credentials belong to one project, so a new project needs its own.

### Step 2: record the ID in `testerarmy/README.md`

```markdown
| Credential | Kind | ID |
|---|---|---|
| Staging learner (email sign-in) | login | `<credentialId>` |

Login steps reference the credential by ID. Passwords are stored only in TesterArmy, never in these files.
```

List existing ones any time with `npx testerarmy projects credentials $PROJECT_ID --json`.

### Step 3: use it in a test

Navigate to the sign-in screen with `act` steps, then one `login` step does the typing:

```json
{
  "title": "Enter the saved staging learner email and password in the 'Email Address*' and 'Password*' fields and tap 'Sign in'",
  "type": "login",
  "credentialId": "<credentialId>"
}
```

Name the visible field labels and button in the title so the agent finds them. Follow it with an `assert` for the signed-in screen.

### Several users or roles

Create one credential per role (learner, admin, expired-subscription user…) with clear labels, and list each in the README table. For sign-up flows that need a fresh address, use `{"type":"login","temporaryEmail":true}` instead of a credential.

### Changing a password

The CLI has no in-place edit. Create a new credential, update the `credentialId` in the JSON files (search-replace the old ID), push each with `tests update`, then remove the old one in the dashboard.

### What's allowed in test files

Non-secret values the agent must check, such as the account's email shown on the Profile screen in S6, may appear in `assert` steps. Passwords, OTPs, tokens and API keys never do.

## Writing test cases

Each JSON file is one user journey of 3–10 steps, written as instructions you'd give a teammate who has never seen the code.

### File format

```json
{
  "title": "S4 Sign in with email and reach Home",
  "description": "Email/password sign-in on staging reaches the signed-in home screen.",
  "platform": "mobile",
  "steps": [
    { "title": "Launch the app and wait for the onboarding screen", "type": "act" },
    { "title": "If a notification permission prompt appears, allow it", "type": "act" },
    { "title": "Tap 'Continue with Email'", "type": "act" },
    { "title": "Enter the saved email and password in 'Email Address*' and 'Password*' and tap 'Sign in'",
      "type": "login", "credentialId": "<credentialId>" },
    { "title": "The home screen shows the app header and 'Home' and 'My Courses' tabs", "type": "assert" },
    { "title": "No error message or red error box is visible", "type": "assert" }
  ]
}
```

| Step type | Use for |
| --- | --- |
| `act` | Launching, tapping, typing, scrolling, swiping |
| `assert` | A visible outcome that can clearly pass or fail |
| `login` | Signing in with `credentialId`, or `temporaryEmail: true` |
| `files` | Uploading an attached file |
| `screenshot` | An important visual checkpoint (the title is the label) |

### Rules that made these tests reliable

- Start every test from launch ("Launch the app and wait for the onboarding screen"), then handle the notification prompt.
- Use labels the user sees, quoted exactly when they matter (`'Continue with Email'`, `'Download Curriculum'`). Never use component names or test IDs.
- One job per step; split `act` and `assert`.
- Make asserts specific: name what must be on screen, and add a "no error box / no red screen" assert after risky steps.
- Allow for real variation: "a course list or an empty-state message", "a 'Support' tab may also appear".
- Keep journeys read-only on shared backends: no purchases, tickets or quiz submissions unless test data is reset.
- Maximum 50 steps per test.

### Push a file to TesterArmy

```sh
# create a group once
echo '{"projectId":"<projectId>","name":"Smoke"}' | npx testerarmy groups create --json

# create a new test from its file (prints the test id; add it to README)
npx testerarmy tests create --project <projectId> --group <groupId> --json < testerarmy/smoke/S4-sign-in-email.json

# after editing the file
npx testerarmy tests update <testId> --json < testerarmy/smoke/S4-sign-in-email.json
```

An `update` that includes `steps` replaces the whole array, so always send the full file.

## Running tests

Every run follows the same steps: build a release, upload it to get an `appId`, run a group against that `appId`, then read the results.

```sh
PROJECT_ID=<projectId>
GROUP_ID=<smoke group id>

# 1. Release build pointing at the test backend (staging)
cd android && ./gradlew assembleRelease && cd ..

# 2. Upload (auto-deleted after 7 days); note the app id in the output
npx testerarmy upload-app \
  --app-path android/app/build/outputs/apk/release/app-release.apk \
  --project $PROJECT_ID --remove-after 604800 --json

# 3. Run the group and wait for results
npx testerarmy tests run --group $GROUP_ID --project $PROJECT_ID \
  --platform android --app-id <appId> --wait --json

# One test only
npx testerarmy tests run <testId> --platform android --app-id <appId> --wait --json

# 4. Inspect a run
npx testerarmy runs get <runId> --json        # pass/fail per step
npx testerarmy runs messages <runId> --json   # what the agent saw and did
```

For iOS, upload the Simulator `.app` from `Release-iphonesimulator` and use `--platform ios`. Without `--wait`, exit code 0 only means the run was queued.

Run the Smoke group on every release build and after native changes (`pod install`, Gradle, RN upgrades). Record each run's result and run IDs in your change log.

## Porting checklist for another React Native project

- [ ] **Sign in the CLI**: run `npx testerarmy auth`, then check that `npx testerarmy status --json` shows your workspace. (Already signed in from another project? The same key works.)
- [ ] **Create the project**: `echo '{"name":"<AppName>_MobileApp","projectType":"mobile"}' | npx testerarmy projects create --json`. Copy the project `id`.
- [ ] **Create the Smoke group**: `echo '{"projectId":"<projectId>","name":"Smoke"}' | npx testerarmy groups create --json`. Copy the group `id`.
- [ ] **Get a test user** on the staging backend with stable data, and confirm the app has an email/password sign-in path.
- [ ] **Save the user as a credential** with the hidden-prompt command in *App user credentials → Step 1*. Copy the credential `id`.
- [ ] **Add `testerarmy/README.md`** with tables for workspace, project, groups, tests and credentials, plus the run commands from *Running tests*.
- [ ] **Write the first smoke tests** as JSON: the app launches with no red error screens; onboarding/landing works; sign-in reaches home; the main tabs open. Put the app's real button labels in the steps.
- [ ] **Push each test** with `npx testerarmy tests create --project <projectId> --group <groupId> --json < file.json`, then add each test `id` to the README.
- [ ] **Point the build at staging** (the app's env/config file) and run `./gradlew assembleRelease`. Confirm the bundle has the staging URL: `unzip -p app-release.apk assets/index.android.bundle | LC_ALL=C grep -a -o "<staging-host>[a-z./]*" | sort -u`.
- [ ] **Upload and run Smoke** using steps 2–3 of *Running tests*. Goal: all tests pass twice in a row.
- [ ] **(Optional) CI**: add `TESTERARMY_API_KEY` as a repo secret and the workflow step from *TesterArmy credentials → Option C*.
- [ ] **Switch the env back to production** before a store release build.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `npx testerarmy auth` fails to save | `~/.config` owned by root | `sudo chown -R $USER:staff ~/.config`, then sign in again |
| `status` shows the wrong workspace | `TESTERARMY_API_KEY` set in the shell overrides the saved sign-in | `unset TESTERARMY_API_KEY` or use the right key |
| Every run: "app could not be launched" | The release build crashes on start (e.g. R8/ProGuard strips classes after an upgrade) | Install the same APK on an emulator, read `adb logcat`, add keep rules. This also affects real users. |
| App opens to a blank/red screen | Debug build that needs Metro | Upload a release build |
| Tests hit the wrong backend | Gradle reused an old JS bundle | `./gradlew :app:createBundleReleaseJsAndAssets --rerun assembleRelease`, then check the bundle with `unzip -p … \| grep` |
| `login` step fails with "invalid credentials" | Password changed, or the credential was made for another backend | Create a new credential, update `credentialId` in the JSON, run `tests update` |
| Agent taps the wrong thing | Step text is vague or uses internal names | Quote the visible label and say where it is ("bottom bar", "top right") |
| Flaky failure on a permission prompt | The prompt appears only sometimes | Add "If a … permission prompt appears, allow it" as its own `act` step |
| Can't test rotation, real push, etc. | Not supported by the cloud device | Mark the test blocked and cover it manually |
