#!/usr/bin/env bash
set -e

APP_URL="${IJAZAH_URL:-https://ijazahth.vercel.app/}"
echo "Ijazah v2 (2.0.0) - Desktop Launcher"
echo "Opening $APP_URL..."

if command -v google-chrome >/dev/null 2>&1; then
  google-chrome --app="$APP_URL" >/dev/null 2>&1 &
elif command -v chromium >/dev/null 2>&1; then
  chromium --app="$APP_URL" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  open "$APP_URL"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$APP_URL"
else
  echo "Please open $APP_URL in your browser."
fi
