#!/usr/bin/env bash
# Shared by the normal workflow and the widget refresh's dispatch fallback.
set -euo pipefail
node scripts/test-i18n.cjs
node --test scripts/test-route-*.mjs
npm install --prefix "$RUNNER_TEMP" --no-save --ignore-scripts playwright-core@1.66.1
export NODE_PATH="$RUNNER_TEMP/node_modules"
python3 -m http.server 8000 --bind 127.0.0.1 > "$RUNNER_TEMP/site.log" 2>&1 &
server=$!
trap 'kill "$server"' EXIT
curl --retry 5 --retry-connrefused --fail --silent --show-error http://127.0.0.1:8000/ -o /dev/null
node scripts/test-parity.cjs
