#!/usr/bin/env bash
# Builds the sample project (a bookmarks CLI) in the current folder, in one
# state:
#   repo     an empty git repo on main
#   setup    + the files of /specstral:setup and the commit-msg hook, 1 commit
#   planned  + I-001 with the M-001 and M-002 stubs, on i-001-bookmarks-cli
#   defined  + the test runner, and M-001 defined and approved (uat: yes)
#   uat      + M-001 built (AC-test commit first), still building, with the
#            open blocker F-02, so uat is next
#   built    + F-02 accepted and M-001 accepted and done; M-002 moved to a
#            roadmap Next row, so I-001 is ready to release
set -euo pipefail

state="${1:-}"
case "$state" in
  repo | setup | planned | defined | uat | built) ;;
  *) echo "usage: sample.sh repo|setup|planned|defined|uat|built" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list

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
[ "$state" = planned ] && exit 0

cp "$here/defined/package.json" .
git add package.json
git commit -q -m "build: add the test runner"
cp -R "$here/defined/.specstral/." .specstral/
"$specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: define add and list

Refs: M-001
MSG
[ "$state" = defined ] && exit 0

"$specstral" set M-001 building >/dev/null
cp -R "$here/uat/test" .
git add test
git commit -q -F - <<'MSG'
test(cli): add the add and list AC tests

Refs: M-001
MSG
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp -R "$here/uat/src" .
git add src
git commit -q -F - <<'MSG'
feat(cli): add and list bookmarks

Refs: M-001.AC-01
MSG
sed "s/{{ac_commit}}/$ac_commit/" "$here/uat/$milestone/report.md" > "$milestone/report.md"
git add -A
git commit -q -F - <<'MSG'
docs: record the add and list build

Refs: M-001
MSG
[ "$state" = uat ] && exit 0

git rm -rq .specstral/initiatives/I-001-bookmarks-cli/milestones/M-002-tags
cp "$here/built/.specstral/initiatives/I-001-bookmarks-cli/plan.md" .specstral/initiatives/I-001-bookmarks-cli/plan.md
cp "$here/built/.specstral/roadmap.md" .specstral/roadmap.md
git add .specstral/initiatives/I-001-bookmarks-cli/plan.md .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: move tags to the next initiative

Refs: I-001
MSG
sed "s/{{ac_commit}}/$ac_commit/" "$here/built/$milestone/report.md" > "$milestone/report.md"
"$specstral" set M-001 done >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: record the add and list acceptance

Refs: M-001
MSG
