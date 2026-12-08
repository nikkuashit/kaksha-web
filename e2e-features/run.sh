#!/usr/bin/env bash
# Usage: ./e2e-features/run.sh [NN ...] [playwright args]
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p /tmp/kaksha-e2e/shots /tmp/kaksha-e2e/auth
files=()
args=()
for a in "$@"; do
  if [[ "$a" =~ ^[0-9]{2}$ ]]; then files+=("e2e-features/${a}-"); else args+=("$a"); fi
done
exec npx playwright test -c e2e-features/playwright.config.ts ${files[@]+"${files[@]}"} ${args[@]+"${args[@]}"}
