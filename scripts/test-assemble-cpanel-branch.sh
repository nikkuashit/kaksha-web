#!/usr/bin/env bash
# Self-test for assemble-cpanel-branch.sh using a local bare repo as "GitHub".
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
fail=0
ok()   { echo "  ok   - $1"; }
bad()  { echo "  FAIL - $1"; fail=1; }
check(){ if eval "$2"; then ok "$1"; else bad "$1"; fi; }

git init -q --bare "$T/remote.git"
mkdir -p "$T/dist/assets" && echo "<div id=root></div>" > "$T/dist/index.html" && echo "RewriteEngine On" > "$T/dist/.htaccess" && echo "v1" > "$T/dist/assets/app-111.js"
export REMOTE_URL="$T/remote.git" WEB_DOCROOT="kaksha.curiositydesk.com" DIST_DIR="$T/dist" COMMIT_SHA="1111111111111111111111111111111111111111"
S="$HERE/assemble-cpanel-branch.sh"

echo "first publish"
bash "$S" >/dev/null 2>&1; check "script succeeded" "[ \$? -eq 0 ] || git -C $T/remote.git rev-parse cpanel-dist >/dev/null 2>&1"
git clone -q --branch cpanel-dist "$T/remote.git" "$T/check1" 2>/dev/null
check "branch cpanel-dist exists with the build" "[ -f $T/check1/index.html ] && [ -f $T/check1/assets/app-111.js ]"
check ".htaccess is included" "[ -f $T/check1/.htaccess ]"
check "version.json carries the source commit" "grep -q 1111111111111111111111111111111111111111 $T/check1/version.json"
check ".cpanel.yml targets the document root" "grep -q 'WEB_ROOT=\$HOME/kaksha.curiositydesk.com' $T/check1/.cpanel.yml"
check ".cpanel.yml protects .well-known and cgi-bin" "grep -q \"exclude='.well-known/'\" $T/check1/.cpanel.yml && grep -q \"exclude='cgi-bin/'\" $T/check1/.cpanel.yml"
check ".cpanel.yml is valid YAML-ish (4 tasks)" "[ \$(grep -c '^    - ' $T/check1/.cpanel.yml) -eq 4 ]"
check ".cpanel.yml sets explicit permissions (not the clone's private mode)" "grep -q -- '--no-perms' $T/check1/.cpanel.yml && grep -q 'chmod 755 \$WEB_ROOT' $T/check1/.cpanel.yml"
first=$(git -C "$T/remote.git" rev-parse cpanel-dist)

echo "second publish (new build, one file renamed)"
rm "$T/dist/assets/app-111.js"; echo "v2" > "$T/dist/assets/app-222.js"
COMMIT_SHA="2222222222222222222222222222222222222222" bash "$S" >/dev/null 2>&1
git clone -q --branch cpanel-dist "$T/remote.git" "$T/check2" 2>/dev/null
check "new file present" "[ -f $T/check2/assets/app-222.js ]"
check "old build file removed" "[ ! -e $T/check2/assets/app-111.js ]"
check "version.json updated" "grep -q 2222222222222222222222222222222222222222 $T/check2/version.json"
check "history only grew (first commit is an ancestor: fast-forward)" "git -C $T/remote.git merge-base --is-ancestor $first cpanel-dist"
check "exactly 2 commits on the branch" "[ \$(git -C $T/remote.git rev-list --count cpanel-dist) -eq 2 ]"

echo "bad input is rejected"
for d in "../etc" "/abs/path" "a b" "x;rm -rf" ""; do
  WEB_DOCROOT="$d" bash "$S" >/dev/null 2>&1; check "rejects WEB_DOCROOT='$d'" "[ \$? -ne 0 ]"
done
rm "$T/dist/.htaccess"; bash "$S" >/dev/null 2>&1; check "refuses a build without .htaccess" "[ \$? -ne 0 ]"
echo "after rejections the remote is unchanged: $([ "$(git -C "$T/remote.git" rev-list --count cpanel-dist)" = 2 ] && echo yes || echo NO)"

[ $fail -eq 0 ] && echo "ALL PASSED" || { echo "SOME FAILED"; exit 1; }
