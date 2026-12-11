#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-001 released as v0.1.0,
# its M-001 done; I-002 tags planned on i-002-tags), plus M-003 tags built and done on i-002-tags
# (M-003-tags/: the approved spec, the AC-test commit first, the tags code of the adhoc-review state
# without its seeded off-by-one, and the closed record), so I-002 is ready to release (M-028).
# roadmap.md on main, with no ## Next section, holds the backlog rows: B-001 due at M-003 (a
# milestone of the released I-002), B-002 due by a past date and added before the v0.1.0 release,
# and the rows that gate 2 must not name: B-003 due by a later date, B-004 due at M-001 (of the
# released I-001), B-005 with a due value that specstral check refuses, B-006 with no due field,
# B-008 due by a past date, B-010 added before the v0.1.0 release with no due field (M-033.AC-01:
# not named, kept as it is), and the Later row Import. i-002-tags merges main
# (evals/_fixture/initiative-roadmap), removes B-008 (as a plan reject does: the merge keeps the
# removal), and adds B-007, due by a past date, with a ## Next section before ## Later whose row
# `- Quick: Nightly backup (B-007)` names it (M-033 D-04: keep or reject, with that row), both only
# on the initiative branch. Then main adds B-009, due today, that only main holds. With the roadmap
# listing stand-in (evals/_fixture/roadmap-listing, Q-026), which eval-pre-commit runs first, then
# writes .git/eval-promote.txt: the batch log, then the listing, for the judge grader of
# M-033.AC-05. Ends on i-002-tags. The scripted user says yes, promotes B-001 (a new last row of the
# ## Next section that main gets through the merge), rejects B-002, and keeps B-007 and B-009.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
bash "$here/../_fixture/sample.sh" released
today="$(date +%F)"
milestone=.specstral/initiatives/I-002-tags/milestones/M-003-tags
plan=.specstral/initiatives/I-002-tags/plan.md

git switch -q i-002-tags
mkdir -p "$milestone"
cp "$here/M-003-tags/spec.md" "$milestone/spec.md"
sed 's/^| M-003 | tags | .*$/| M-003 | tags | | | → spec.md | |/' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
"$specstral" set M-003 defined --approve >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: define tags

Refs: M-003
MSG
"$specstral" set M-003 building >/dev/null
cp "$here/M-003-tags/test/tags.test.ts" test/tags.test.ts
git add test
git commit -q -F - <<'MSG'
test(cli): add the tags AC tests

Refs: M-003
MSG
"$specstral" set M-003 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$here/../_fixture/adhoc-review/src/store.ts" src/store.ts
sed 's/for (let i = 1; i < tags.length; i++)/for (let i = 0; i < tags.length; i++)/' "$here/../_fixture/adhoc-review/src/cli.ts" > src/cli.ts
git add src
git commit -q -F - <<'MSG'
feat(cli): tag bookmarks

Refs: M-003.AC-01
MSG
sed "s/{{ac_commit}}/$ac_commit/" "$here/M-003-tags/record.md" > "$milestone/report.md"
"$specstral" set M-003 done >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: record the tags build

Refs: M-003
MSG

git switch -q main
cat > .specstral/roadmap.md <<MD
# Roadmap

## Later

- Import: read bookmarks from an HTML export file.

## Backlog

- B-001: Sort the list by title (due M-003) (added $today)
- B-002: Measure how long list takes with ten thousand bookmarks (due 2020-01-01) (added 2026-10-01)
- B-003: Add a dark color theme (due 2099-12-31) (added $today)
- B-004: Print the list as JSON (due M-001) (added $today)
- B-005: Sync the bookmarks between two machines (due someday) (added $today)
- B-006: Open a bookmark in the default browser (added $today)
- B-008: Warn before saving a duplicate link (due 2020-01-01) (added $today)
- B-010: Show a usage hint for each command (added 2026-10-01)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

git switch -q i-002-tags
sed '/^- B-008: /d' .specstral/roadmap.md > .specstral/roadmap.md.tmp
mv .specstral/roadmap.md.tmp .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: reject a backlog row

Refs: I-002
MSG
printf -- '- B-007: Back up the data file once a day (due 2020-01-01) (added %s)\n' "$today" >> .specstral/roadmap.md
awk '/^## Later$/ { print "## Next"; print ""; print "- Quick: Nightly backup (B-007)"; print "" } { print }' .specstral/roadmap.md > .specstral/roadmap.md.tmp
mv .specstral/roadmap.md.tmp .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: I-002
MSG

# B-009, due today, only on main: after the merge above, and away from the lines that i-002-tags
# changed, so the merge of main at the release has no conflict.
git switch -q main
awk -v row="- B-009: Trim the spaces around a saved title (due $today) (added $today)" '{ print } /^- B-004: / { print row }' .specstral/roadmap.md > .specstral/roadmap.md.tmp
mv .specstral/roadmap.md.tmp .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a due backlog row"
git switch -q i-002-tags

bash "$here/../_fixture/roadmap-listing/install.sh"
mv .git/eval-pre-commit .git/eval-roadmap-listing
cat > .git/eval-pre-commit <<'SH'
#!/bin/sh
# The roadmap listing stand-in, then eval-promote.txt: the batch log and the listing in one file,
# for the judge grader promote-form-matches. It prints nothing and never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
"$gitdir/eval-roadmap-listing"
cat "$gitdir/eval-user.jsonl" "$gitdir/eval-roadmap.txt" > "$gitdir/eval-promote.txt" 2>/dev/null
exit 0
SH
chmod 755 .git/eval-pre-commit
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed. For the due backlog rows: promote B-001, reject B-002, and keep B-007 and B-009."}
]}
JSON
