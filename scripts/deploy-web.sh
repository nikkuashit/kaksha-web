#!/usr/bin/env bash
# Build the web app and publish it to a cPanel document root over SSH.
#
#   DEPLOY_TARGET   where to publish, e.g. user@host:/home/user/kaksha.curiositydesk.com/
#                   (a plain local folder also works, handy for testing)
#   DEPLOY_SSH_PORT SSH port (default 22)
#   SKIP_INSTALL=1  skip `npm ci` (use when node_modules is already installed)
#
# --delete keeps the server folder an exact copy of the build, but never
# touches .well-known (HTTPS certificate renewal) or cgi-bin.
set -euo pipefail

: "${DEPLOY_TARGET:?Set DEPLOY_TARGET, e.g. user@host:/home/user/kaksha.curiositydesk.com/}"
cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [ "${SKIP_INSTALL:-0}" != "1" ]; then
  npm ci --legacy-peer-deps
fi
npm run build

# A build without these would give a broken or non-refreshable site.
for f in dist/index.html dist/.htaccess; do
  [ -f "$f" ] || { echo "ERROR: $f is missing from the build; not publishing." >&2; exit 1; }
done

rsync -az --delete \
  --exclude='.well-known/' --exclude='cgi-bin/' \
  -e "ssh -p ${DEPLOY_SSH_PORT:-22}" \
  dist/ "$DEPLOY_TARGET"
echo "Published dist/ to $DEPLOY_TARGET"
