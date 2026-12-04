#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="$ROOT_DIR/build"
APP_DIR="$BUILD_DIR/MoveNow.app"

if [[ ! -d "$APP_DIR" ]]; then
  echo "Error: $APP_DIR not found. Run ./scripts/build.sh first." >&2
  exit 1
fi

DEFAULT_VERSION="$(/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$APP_DIR/Contents/Info.plist" 2>/dev/null || echo "0.1.2")"
VERSION="${1:-$DEFAULT_VERSION}"

ZIP_PATH="$BUILD_DIR/MoveNow-v${VERSION}-macOS-universal.zip"
DMG_PATH="$BUILD_DIR/MoveNow-v${VERSION}-macOS-universal.dmg"
STAGE_DIR="$BUILD_DIR/dmg-staging"

rm -rf "$STAGE_DIR" "$ZIP_PATH" "$DMG_PATH"
mkdir -p "$STAGE_DIR"

echo "Creating universal ZIP archive: $ZIP_PATH"
ditto -c -k --sequesterRsrc --keepParent "$APP_DIR" "$ZIP_PATH"

echo "Preparing DMG staging directory..."
ditto "$APP_DIR" "$STAGE_DIR/MoveNow.app"
ln -s /Applications "$STAGE_DIR/Applications"

echo "Creating compressed DMG image: $DMG_PATH"
hdiutil create \
  -volname "MoveNow" \
  -srcfolder "$STAGE_DIR" \
  -ov \
  -format UDZO \
  -imagekey zlib-level=9 \
  "$DMG_PATH" >/dev/null

rm -rf "$STAGE_DIR"

echo "Packaged macOS release artifacts:"
ls -lh "$ZIP_PATH" "$DMG_PATH"
