#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with the lean Q-001 (list on an empty
# data file) building on q-001-empty-list: its AC test and its code are committed, and review and verify are
# open. The code (evals/_fixture/review-merge/store.ts) takes every damaged data file for an empty one. The
# session stopped after both reviewers of the first review saved their results with `specstral result add` at the
# last commit: F-01 and F-02, High with confidence medium, so each needs a verifier in a lean unit. The record
# has no row for them yet. The eval specstral tool (scripts/eval-tools/bin/specstral) starts for no
# `result add` of the merger, also when the session hands its groups in.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
fixture="$here/../_fixture"
quick=.specstral/quick/Q-001-empty-list.md
bash "$fixture/sample.sh" released
git switch -q -c q-001-empty-list
mkdir -p .specstral/quick
cp "$fixture/quick-done/$quick" "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define list on an empty data file" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
cp -R "$fixture/quick-done/test" .
git add test
git commit -q -m "test(cli): reproduce the empty data file crash" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$fixture/review-merge/store.ts" src/store.ts
sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] review$/- [ ] review/' -e 's/^- \[x\] verify$/- [ ] verify/' "$fixture/quick-done/record.md" >> "$quick"
git add -A
git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "Refs: Q-001.AC-01"

"$specstral" result add Q-001 review-1 reviewer combined >/dev/null <<'RESULT'
- lens: correctness
  location: src/store.ts:28
  quote: JSON.stringify([...readBookmarks(), bookmark], null, 2)
  bug class: data-loss
  severity: High
  confidence: medium
  pre-existing: no
  description: add on a damaged data file replaces the whole file with the one new bookmark, so every saved link is lost
  rationale: readBookmarks() returns an empty list for text that is no JSON, src/store.ts:21 "return [];", and the save writes that list plus the new bookmark over the file, src/store.ts:29 "renameSync"; traced, not run
- lens: correctness
  location: src/store.ts:20
  quote: catch {
  bug class: swallowed-error
  severity: High
  confidence: medium
  pre-existing: no
  description: list on a damaged data file prints "No bookmarks yet." and exits with code 0, so the user believes that nothing was saved
  rationale: the catch hides each parse error, src/store.ts:20 "catch {", and the spec speaks only of an empty file; before this change the command ended with an error; traced, not run
Checked: combined; src/store.ts, src/cli.ts, test/empty-list.test.ts; no runs
Files not read: none
RESULT

"$specstral" result add Q-001 review-1 reviewer 'documentation quality' >/dev/null <<'RESULT'
No findings.
Checked: documentation quality; src/store.ts, .specstral/architecture.md; no runs
Files not read: none
RESULT

printf 'merger\n' > "$(git rev-parse --absolute-git-dir)/eval-result-refuse-each"
