#!/bin/bash
# Builds Notchling.app. Usage: bash build.sh [check|run]
set -euo pipefail
cd "$(dirname "$0")"
swift build -c release
BIN="$(swift build -c release --show-bin-path)/Notchling"
if [ "${1:-}" = "check" ]; then exec "$BIN" --check; fi
APP=dist/Notchling.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$BIN" "$APP/Contents/MacOS/"
cp Info.plist "$APP/Contents/"
cp Resources/creature.html Resources/creature.js "$APP/Contents/Resources/"
codesign --force --sign - "$APP"
echo "Built $APP"
if [ "${1:-}" = "run" ]; then open "$APP"; fi
