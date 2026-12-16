#!/usr/bin/env bash
# Release archives per environment.
#
#   scripts/archive.sh <ios|android|all> <development|staging|production>
#
# iOS     → build/archives/ios/ISTQuest-<env>-<timestamp>.xcarchive
#           (Release, signed; open in Xcode Organizer to distribute / export an .ipa)
# Android → build/archives/android/ISTQuest-<env>-<timestamp>.aab  (Play Store)
#           build/archives/android/ISTQuest-<env>-<timestamp>.apk  (direct install)
#
# The env file (.env.<env>) is passed to react-native-config with ENVFILE, so the
# archive talks to that environment's APIs.
set -euo pipefail

PLATFORM="${1:-}"
ENV_NAME="${2:-}"

usage() {
  echo "usage: scripts/archive.sh <ios|android|all> <development|staging|production>" >&2
  exit 1
}

case "$PLATFORM" in ios | android | all) ;; *) usage ;; esac
case "$ENV_NAME" in development | staging | production) ;; *) usage ;; esac

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENVFILE=".env.$ENV_NAME"
if [ ! -f "$ENVFILE" ]; then
  echo "✖ $ENVFILE not found (copy .env.example)" >&2
  exit 1
fi
export ENVFILE

STAMP="$(date +%Y%m%d-%H%M)"
NAME="ISTQuest-$ENV_NAME-$STAMP"
OUT="$ROOT/build/archives"

archive_ios() {
  echo "▶ iOS archive ($ENVFILE)"
  mkdir -p "$OUT/ios"
  local archive="$OUT/ios/$NAME.xcarchive"
  local status=0
  (
    cd ios
    # -allowProvisioningUpdates: automatic signing may create / refresh profiles
    # (needs the Apple ID with the team signed in under Xcode → Settings → Accounts)
    xcodebuild \
      -workspace ISTQuest.xcworkspace \
      -scheme ISTQuest \
      -configuration Release \
      -sdk iphoneos \
      -destination 'generic/platform=iOS' \
      -archivePath "$archive" \
      -allowProvisioningUpdates \
      archive
  ) || status=$?

  # xcodebuild can fail AFTER writing a complete archive, while cleaning up its
  # temporary files ("“ISTQuest” couldn't be removed … Operation not permitted",
  # seen with DerivedData on an external volume). Trust the archive if it holds
  # a signed app with its JS bundle.
  local app="$archive/Products/Applications/ISTQuest.app"
  if [ "$status" -ne 0 ]; then
    if [ -f "$app/main.jsbundle" ] && codesign --verify "$app" 2>/dev/null; then
      echo "⚠ xcodebuild exited with $status, but the archive is complete and signed (cleanup error only)"
    else
      echo "✖ iOS archive failed (xcodebuild exit $status)" >&2
      exit "$status"
    fi
  fi
  echo "✔ $archive"
}

archive_android() {
  echo "▶ Android release bundle + apk ($ENVFILE)"
  mkdir -p "$OUT/android"
  (
    cd android
    # No `clean` in the same Gradle run: with React Native's native (CMake/prefab)
    # build it deletes generated files the run still needs and the configure step
    # fails. Gradle rebuilds what changed (incl. the ENVFILE values) by itself;
    # to start fresh, run `./gradlew clean` on its own first.
    ./gradlew bundleRelease assembleRelease
  )
  cp android/app/build/outputs/bundle/release/app-release.aab "$OUT/android/$NAME.aab"
  cp android/app/build/outputs/apk/release/app-release.apk "$OUT/android/$NAME.apk"
  echo "✔ $OUT/android/$NAME.aab"
  echo "✔ $OUT/android/$NAME.apk"
}

case "$PLATFORM" in
  ios) archive_ios ;;
  android) archive_android ;;
  all)
    archive_android
    archive_ios
    ;;
esac
