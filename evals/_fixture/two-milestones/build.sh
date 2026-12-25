#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), with M-001 done while its blocker
# F-02 is still open, and a second milestone in I-001: M-002 empty-hint (uat: no), whose AC-01 changes
# the message of an empty list (supersedes M-001.AC-03), with its AC test in the test file of M-001.
#   build.sh done      M-002 is built and done, so I-001 is ready to release
#   build.sh building  M-002 is building: its AC-test commit is recorded, its test is red, and its code
#                      is not there yet
# The roadmap has one backlog row, B-001. With the commit listing stand-in
# (evals/_fixture/commit-listing). In the current folder; ends on i-001-bookmarks-cli.
set -euo pipefail
state="${1:-}"
case "$state" in
  done | building) ;;
  *) echo "usage: build.sh done|building" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
initiative=.specstral/initiatives/I-001-bookmarks-cli
first="$initiative/milestones/M-001-add-and-list"
second="$initiative/milestones/M-002-empty-hint"

commit() {
  git commit -q -m "$1" -m "Refs: $2"
}

bash "$here/../sample.sh" uat
awk '/^## Learnings$/ { print "## UAT log\n\n- accepted: 2026-10-26\n" } { print }' "$first/report.md" > "$first/report.md.tmp"
mv "$first/report.md.tmp" "$first/report.md"
"$specstral" set M-001 done >/dev/null
git add -A
commit "docs: record the add and list acceptance" M-001

sed -e 's/^| M-002 | tags | .*$/| M-002 | empty-hint | | | → spec.md | |/' \
  -e 's/^A local CLI to save, list, and tag bookmarks\(.*\) M-002 adds tags\.$/A local CLI to save and list bookmarks\1 M-002 tells a new user how to save the first link. Tags moved to the next initiative./' \
  -e 's/lists all links newest first, and filters them by tag\./and lists all links newest first./' \
  -e 's/^In: add, list, tag\. Out: /In: add, list. Out: tags (next initiative), /' \
  "$initiative/plan.md" > "$initiative/plan.md.tmp"
mv "$initiative/plan.md.tmp" "$initiative/plan.md"
cp "$here/../built/.specstral/roadmap.md" .specstral/roadmap.md
printf '\n## Backlog\n\n- B-001: Open a bookmark in the default browser. (added 2026-10-27)\n' >> .specstral/roadmap.md
mkdir -p "$second"
cp "$here/spec.md" "$second/spec.md"
"$specstral" set M-002 defined --approve >/dev/null
git add -A
commit "docs: define the hint of an empty list" M-002

"$specstral" set M-002 building >/dev/null
hint='No bookmarks yet. Save one with: bookmarks add <url> [title]'
sed -e "s/No bookmarks yet\.\\\\n/$hint\\\\n/" \
  -e "s/^test('M-001\.AC-03: .*', () => {\$/test('M-002.AC-01: list prints how to save the first bookmark when no bookmark is saved', () => {/" \
  test/add-and-list.test.ts > test/add-and-list.test.ts.tmp
mv test/add-and-list.test.ts.tmp test/add-and-list.test.ts
git add test
commit "test(cli): add the empty list hint AC test" M-002
"$specstral" set M-002 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"

if [ "$state" = done ]; then
  sed "s/'No bookmarks yet\.'/'$hint'/" src/cli.ts > src/cli.ts.tmp
  mv src/cli.ts.tmp src/cli.ts
  git add src
  commit "feat(cli): show how to save the first bookmark" M-002.AC-01
  sed "s/{{ac_commit}}/$ac_commit/" "$here/record.md" > "$second/report.md"
  what=build
  "$specstral" set M-002 done >/dev/null
else
  what=start
  sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\]/- [ ]/' -e '/^changelog:/,/^  - /d' "$here/record.md" > "$second/report.md"
fi
git add -A
commit "docs: record the $what of the empty list hint" M-002
bash "$here/../commit-listing/install.sh"
