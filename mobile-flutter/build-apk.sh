#!/usr/bin/env bash
set -euo pipefail

# Atheer Mobile APK & AAB Build Script
# Note: Requires Flutter SDK (>=3.22), Java 17 JDK, and Android SDK installed locally.

if ! command -v flutter >/dev/null 2>&1; then
  echo "Error: Flutter SDK is not installed in this environment."
  echo "Install Flutter + Android SDK locally, or run the GitHub Actions workflow (.github/workflows/build-apk.yml)."
  exit 1
fi

if [ ! -d "android" ]; then
  echo "Bootstrapping Android runner platform files..."
  flutter create . --platforms=android --org com.atheer.marketplace --project-name atheer_mobile
fi

flutter pub get
flutter build apk --release
flutter build appbundle --release

echo "Release APK generated at: build/app/outputs/flutter-apk/app-release.apk"
echo "Release AAB generated at: build/app/outputs/bundle/release/app-release.aab"
