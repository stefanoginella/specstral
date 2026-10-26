#!/usr/bin/env bash
# Builds the sample project (a bookmarks CLI, before any code) in the current
# folder, in one state:
#   repo     an empty git repo on main
#   setup    + the files of /specstral:setup and the commit-msg hook, 1 commit
#   planned  + I-001 with the M-001 and M-002 stubs, on i-001-bookmarks-cli
set -euo pipefail

state="${1:-}"
case "$state" in
  repo | setup | planned) ;;
  *) echo "usage: sample.sh repo|setup|planned" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

git init -q -b main
git config user.name "Sample User"
git config user.email "sample@example.com"
git config commit.gpgsign false
[ "$state" = repo ] && exit 0

cp -R "$here/setup/." .
hooks="$(git rev-parse --git-path hooks)"
mkdir -p "$hooks"
install -m 755 "$here/../../plugin/templates/commit-msg" "$hooks/commit-msg"
git add -A
git commit -q -m "chore: set up specstral"
[ "$state" = setup ] && exit 0

git switch -q -c i-001-bookmarks-cli
cp -R "$here/planned/." .
git add -A
git commit -q -F - <<'MSG'
docs: plan the bookmarks CLI

Add the initiative plan, the project files, and the M-001 and M-002
stubs.

Refs: I-001
MSG
