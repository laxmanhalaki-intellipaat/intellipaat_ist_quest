# App Access Control API: Force Update, Suggested Update & Maintenance

**For:** Backend team  
**App:** IST Campus (`com.intellipaat.myist`), iOS and Android  
**Date:** 2026-11-23

## Summary

Backend provides **two endpoints**:

1. **`GET /app-config`**: public. The app reads it at launch.
2. **`PATCH /app-config`**: admin only. The admin panel uses it to change the settings.

Backend **only stores and returns the settings**. The app decides what to show (maintenance screen, force update, update suggestion) from the GET response.

The settings are kept **per platform** (`ios`, `android`), because the two apps are released on different days and their build numbers are counted separately.

---

## Terms

| Term | Field | Meaning | What the app does |
|---|---|---|---|
| Current version | `current` | Newest version **live in the store** for that platform | App older than this → **suggests** an update (user can skip) |
| Stable version | `min_stable` | Oldest version still allowed | App older than this → **forces** an update (app blocked) |
| Maintenance | `maintenance` | On/off switch with optional time window and message | Active for this platform → **maintenance screen** (app blocked) |

Each version has a display version (`"1.3.0"`) and a **build number** (`45`). **The app compares the build number**, because integers can't be misread the way `"1.10"` vs `"1.9"` can.

---

## 1. `GET /app-config`

- **Auth:** none. It must work before login (splash and login screens).
- **Query params:** none. The response contains **both platforms**; the app picks its own.
- **Envelope:** same as the other IST APIs (`status`, `status_code`, `message`, `data`).

### Response

```json
{
  "status": "1",
  "status_code": 200,
  "message": "OK",
  "data": {
    "server_time": "2026-11-23T14:05:00+05:30",
    "updated_at": "2026-11-23T11:30:00+05:30",

    "platforms": {
      "ios": {
        "current":    { "version": "1.3.0", "build": 45 },
        "min_stable": { "version": "1.2.0", "build": 42 },
        "store_url": "https://apps.apple.com/app/id0000000000",
        "release_notes": ["Faster calendar", "Bug fixes"],
        "maintenance": {
          "enabled": false,
          "title": null,
          "message": null,
          "starts_at": null,
          "ends_at": null
        }
      },
      "android": {
        "current":    { "version": "1.3.1", "build": 47 },
        "min_stable": { "version": "1.2.0", "build": 40 },
        "store_url": "https://play.google.com/store/apps/details?id=com.intellipaat.myist",
        "release_notes": ["Faster calendar", "Bug fixes"],
        "maintenance": {
          "enabled": true,
          "title": "We'll be right back",
          "message": "IST Campus is being upgraded. Classes and attendance are safe.",
          "starts_at": "2026-11-25T22:00:00+05:30",
          "ends_at": "2026-11-26T01:00:00+05:30"
        }
      }
    }
  }
}
```

### Top-level fields (`data`)

| Field | Type | Required | Notes |
|---|---|---|---|
| `server_time` | ISO 8601 with offset | ✅ | Current server time. The app checks the maintenance window against this, not the phone's clock (which can be wrong) |
| `updated_at` | ISO 8601 with offset | ✅ | When an admin last changed anything |
| `platforms.ios` | object | ✅ | iOS settings (below) |
| `platforms.android` | object | ✅ | Android settings (below) |

### Per-platform fields (`data.platforms.ios` / `data.platforms.android`)

| Field | Type | Required | Notes |
|---|---|---|---|
| `current.version` | string `x.y.z` | ✅ | Shown to the user, e.g. "Version 1.3.0 is available" |
| `current.build` | integer | ✅ | Build number of the newest store version |
| `min_stable.version` | string `x.y.z` | ✅ | Shown on the force-update screen |
| `min_stable.build` | integer | ✅ | Oldest allowed build. Must be ≤ `current.build` |
| `store_url` | string | ✅ | App Store link (iOS) / Play Store link (Android) |
| `release_notes` | string[] | – | Bullet points shown with the update. Empty array if none |
| `maintenance.enabled` | boolean | ✅ | The maintenance switch |
| `maintenance.title` | string \| null | – | The app shows a default title if null |
| `maintenance.message` | string \| null | – | The app shows a default message if null |
| `maintenance.starts_at` | ISO 8601 \| null | – | Window start. `null` = starts immediately |
| `maintenance.ends_at` | ISO 8601 \| null | – | Window end. `null` = until switched off. Shown to the user as "Back by …" |

**All four `maintenance` fields must always be present** (use `null`, don't omit keys), and both platforms must always be in the response.

---

## 2. `PATCH /app-config`

- **Auth:** admin only (admin panel).
- **Body:** JSON. **Partial update**: send only the fields that change, plus `platform`.
- **Response:** the full config, in the same shape as `GET /app-config` → `data`.

### Request fields

| Field | Type | Required | Notes |
|---|---|---|---|
| `platform` | `"ios"` \| `"android"` \| `"all"` | ✅ | `"all"` applies the same change to both platforms (maintenance only; see validation) |
| `current` | `{ "version": string, "build": int }` | – | |
| `min_stable` | `{ "version": string, "build": int }` | – | |
| `store_url` | string | – | |
| `release_notes` | string[] | – | Replaces the whole list |
| `maintenance` | object | – | Any subset of `enabled`, `title`, `message`, `starts_at`, `ends_at`. Only the keys sent are changed; send `null` to clear one |

### Examples

**New Android version is live on Play Store → suggest it to users**
```json
{
  "platform": "android",
  "current": { "version": "1.3.1", "build": 47 },
  "release_notes": ["Faster calendar", "Bug fixes"]
}
```

**Force all iOS users below 1.3.0 to update**
```json
{
  "platform": "ios",
  "min_stable": { "version": "1.3.0", "build": 45 }
}
```

**Schedule maintenance on both platforms**
```json
{
  "platform": "all",
  "maintenance": {
    "enabled": true,
    "title": "Scheduled maintenance",
    "message": "We're upgrading our servers. Back by 1 AM.",
    "starts_at": "2026-11-25T22:00:00+05:30",
    "ends_at": "2026-11-26T01:00:00+05:30"
  }
}
```

**Maintenance on Android only, starting now, no end time**
```json
{
  "platform": "android",
  "maintenance": { "enabled": true, "starts_at": null, "ends_at": null }
}
```

**End maintenance on Android**
```json
{ "platform": "android", "maintenance": { "enabled": false } }
```

### Validation (reject with `status_code: 400` and a clear `message`)

| Rule | Message (example) | Why |
|---|---|---|
| `platform` is required and one of `ios` / `android` / `all` | "platform must be ios, android or all." | |
| `current`, `min_stable`, `store_url` and `release_notes` are **not** allowed with `platform: "all"` | "Versions and store links must be set per platform." | iOS and Android versions differ |
| `build` is a positive integer; `version` matches `x.y.z` | "build must be a positive integer." | |
| After the update, `min_stable.build ≤ current.build` for that platform | "Stable build cannot be higher than the current build." | Otherwise every user is forced to a version that doesn't exist |
| If both set, `maintenance.ends_at > maintenance.starts_at` | "ends_at must be after starts_at." | |
| Unknown fields | "Unknown field: …" | Catches typos in the admin panel |

---

## 3. Storage (suggestion)

One table, one row per platform:

```sql
CREATE TABLE app_config (
  platform            ENUM('ios','android') PRIMARY KEY,
  current_version     VARCHAR(20)  NOT NULL,
  current_build       INT          NOT NULL,
  min_stable_version  VARCHAR(20)  NOT NULL,
  min_stable_build    INT          NOT NULL,
  store_url           VARCHAR(255) NOT NULL,
  release_notes       JSON         NOT NULL,   -- [] if none
  maint_enabled       BOOLEAN      NOT NULL DEFAULT FALSE,
  maint_title         VARCHAR(100) NULL,
  maint_message       TEXT         NULL,
  maint_starts_at     DATETIME     NULL,
  maint_ends_at       DATETIME     NULL,
  updated_by          INT          NULL,
  updated_at          DATETIME     NOT NULL
);
```

Initial rows (before the first store release):

| platform | current_version | current_build | min_stable_version | min_stable_build | maint_enabled |
|---|---|---|---|---|---|
| ios | 1.0.0 | 1 | 1.0.0 | 1 | false |
| android | 1.0.0 | 1 | 1.0.0 | 1 | false |

**Audit log (strongly recommended):** record every PATCH: who, when, platform, before → after. One wrong `min_stable` blocks every user on that platform, so it must be easy to see who changed it and to undo.

```sql
CREATE TABLE app_config_audit (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  platform   VARCHAR(10) NOT NULL,   -- ios / android / all
  before_json JSON NOT NULL,
  after_json  JSON NOT NULL,
  changed_by INT NOT NULL,
  changed_at DATETIME NOT NULL
);
```

---

## 4. How the app uses the GET (for reference)

The app does this itself; nothing is needed from backend beyond the GET response.

1. **Its own platform:** reads `data.platforms.<ios|android>`.
2. **Decision order:**
   1. `maintenance.enabled` and `server_time` inside `starts_at`…`ends_at` → **maintenance screen** (blocked, with a Retry button that calls the GET again).
   2. App build < `min_stable.build` → **force update screen** (blocked; button opens `store_url`).
   3. App build < `current.build` → **update dialog** (Update / Later; "Later" hides it for 24 h or until a newer `current.build`).
   4. Otherwise → normal app.
3. **When it calls:** at launch (with a ~4 s timeout) and when the app returns to the foreground (at most every 15 minutes).
4. **If the GET fails:** the app uses its last saved copy. If it has none, it **lets the user in**, so a broken config API never locks users out.

---

## 5. Release process (admin panel)

1. Release build N to the store(s).
2. **Only after** it is live in a store: PATCH that platform's `current` → users on older builds see the suggestion.
3. When old builds must stop working: PATCH that platform's `min_stable` → users below it are forced to update.
4. Planned downtime: PATCH `maintenance` with `starts_at` / `ends_at` ahead of time; set `enabled: false` to end early.

> Never set `current` or `min_stable` to a build that isn't live in that store yet. Users would be sent to a version they can't download.

---

## 6. Open questions

1. **Endpoint paths:** REST style (`/wp-json/api/v1/app-config`) or IST style (`V1/ist_app.php?type=getAppConfig` / `type=updateAppConfig`)? The JSON shapes above work with either.
2. **iOS App Store ID** for `store_url`, once the App Store Connect record exists.
3. **Tester access during maintenance:** needed? If yes, add `maintenance.bypass_user_ids: []` per platform and the app will let those logged-in users through.
