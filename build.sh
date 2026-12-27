#!/bin/bash
# Builds Notchling.app. Usage: bash build.sh [check|run|quit]
set -euo pipefail
cd "$(dirname "$0")"

quit_app() {
  pkill -x -U "$(id -u)" Notchling || return 1
  while pgrep -x -U "$(id -u)" Notchling >/dev/null; do sleep 0.1; done
}

if [ "${1:-}" = "quit" ]; then
  if quit_app; then echo "Notchling closed"; else echo "Notchling is not running"; fi
  exit 0
fi

swift build -c release
BIN="$(swift build -c release --show-bin-path)/Notchling"
if [ "${1:-}" = "check" ]; then exec "$BIN" --check; fi
APP=dist/Notchling.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$BIN" "$APP/Contents/MacOS/"
cp Info.plist "$APP/Contents/"
cp Resources/creature.html Resources/creature.js Resources/ronin.js Resources/lintel.js Resources/sanba.js "$APP/Contents/Resources/"
codesign --force --sign - "$APP"
echo "Built $APP"
if [ "${1:-}" = "run" ]; then
  quit_app || true  # Replace any copy that is already running.
  open "$APP"
fi
