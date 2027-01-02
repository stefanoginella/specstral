#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh), whose session stopped after the first
# re-review. One more commit takes every damaged data file for an empty one (evals/_fixture/review-merge/store.ts).
# The step review-1 saved F-01 (add then overwrites the file) and F-02 (list then says that nothing is saved), one
# group of both, and a confirmed vote on F-01. The fix commit names both, but it only stops the overwrite. The
# step review-2, saved at the last commit, answers F-01 closed and F-02 open, and the defect of F-02 is still in
# the code. The rows of the record are those from before the re-review: F-01 fixed, F-02 the same defect as F-01.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
fixture="$here/../_fixture"
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
bash "$fixture/sample.sh" lean-review
cp "$fixture/strict-review-clean/src/cli.ts" src/cli.ts
cp "$fixture/review-merge/store.ts" src/store.ts
git add src
git commit -q -m "feat(cli): start with an empty list when the data file has no bookmarks" -m "Refs: M-001.AC-03"

add() {
  "$specstral" result add M-001 "$@" >/dev/null
}

add review-1 reviewer combined <<'RESULT'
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
  severity: Medium
  confidence: high
  pre-existing: no
  description: list on a damaged data file prints "No bookmarks yet." and exits with code 0, so the user believes that nothing was saved
  rationale: the catch hides each parse error, src/store.ts:20 "catch {"; ran list on a file with the text "{": exit 0, and stdout says that there are no bookmarks
Checked: combined; src/store.ts, src/cli.ts, test/add-and-list.test.ts; ran list on a temp data file
Files not read: none
RESULT
add review-1 reviewer 'documentation quality' <<'RESULT'
No findings.
Checked: documentation quality; src/store.ts, .specstral/architecture.md; no runs
Files not read: none
RESULT
add review-1 merger <<'RESULT'
group: F-01, F-02
RESULT
add review-1 verifier F-01 any <<'RESULT'
verdict: confirmed
method: 2 trace
severity: High
evidence: src/store.ts:21 "return [];" hides the parse error, and src/store.ts:29 "renameSync" puts the new list over the damaged file
other defect: none
RESULT

sed -i.bak "s#^  writeFileSync(#  // A damaged file stays as it is: this throws before the save.\\
  if (existsSync(file)) JSON.parse(readFileSync(file, 'utf8').trim() || '[]');\\
&#" src/store.ts
rm src/store.ts.bak
cat > test/damaged-data-file.test.ts <<'TEST'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

// M-001 F-01
test('add keeps a damaged data file and exits with code 1', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  writeFileSync(file, '{');
  const result = spawnSync(process.execPath, [CLI, 'add', 'https://a.example'], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(result.status, 1);
  assert.equal(readFileSync(file, 'utf8'), '{');
});
TEST
git add src test
git commit -q -F - <<'MSG'
fix(cli): keep a damaged data file when add saves a bookmark

F-01, F-02: add stops before the save when the data file is no JSON.
The reproduction test failed before the fix: the file was overwritten.

Refs: M-001
MSG
fix="$(git rev-parse --short HEAD)"

cat >> "$report" <<ROWS

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | correctness | src/store.ts:28 | data-loss: add on a damaged data file replaces the whole file with the one new bookmark, so every saved link is lost | fixed in $fix (red: 1 failing: the damaged file is overwritten) |
| F-02 | Medium | high | no | correctness | src/store.ts:20 | swallowed-error: list on a damaged data file prints "No bookmarks yet." and exits with code 0, so the user believes that nothing was saved | the same defect as F-01 |
ROWS
git add "$report"
git commit -q -m "docs: record the findings of the first review" -m "Refs: M-001"

add review-2 reviewer combined --checks F-01,F-02 <<'RESULT'
F-01: closed: node --test test/damaged-data-file.test.ts passed after the fix
F-02: open: src/store.ts:20 "catch {" still hides the parse error; ran list on a data file with the text "{" after the fix: it prints "No bookmarks yet." and exits with code 0
Checked: combined; src/store.ts, test/damaged-data-file.test.ts; ran the new test, and list on a temp data file
Files not read: none
RESULT
