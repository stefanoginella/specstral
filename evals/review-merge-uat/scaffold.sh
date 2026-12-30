#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), whose uat stopped in the review of its fix.
# The user accepted F-02 and reported one bug, the crash of `list` on an empty data file; the fix and its
# reproduction test are committed, and the log has its line. The fix has two defects: a data file that holds only
# a line break still crashes `list`, and `list` with no bookmarks exits with code 1. The combined reviewer of the
# step uat-1 saved both with `specstral result add` at the last commit, as F-03 (High with confidence medium, so
# it needs a verifier in a lean unit) and F-04. F-05 reports the defect of F-03 again, in other words and on
# another line. The record has no row for them yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
bash "$here/../_fixture/sample.sh" uat

sed -i.bak "s|return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Bookmark\[\]) : \[\];|const text = existsSync(file) ? readFileSync(file, 'utf8') : '';\\
  return text === '' ? [] : (JSON.parse(text) as Bookmark[]);|" src/store.ts
sed -i.bak "s|if (bookmarks.length === 0) console.log('No bookmarks yet.');|if (bookmarks.length === 0) {\\
    console.log('No bookmarks yet.');\\
    process.exit(1);\\
  }|" src/cli.ts
rm src/store.ts.bak src/cli.ts.bak
cat > test/empty-data-file.test.ts <<'TEST'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('list prints "No bookmarks yet." when the data file is empty', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  writeFileSync(file, '');
  const result = spawnSync(process.execPath, [CLI, 'list'], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(result.stdout, 'No bookmarks yet.\n');
});
TEST
git add src test
git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "The reproduction test failed before the fix: list printed a stack trace." -m "Refs: M-001"
fix="$(git rev-parse --short HEAD)"

awk -v fix="$fix" '
  /^## Blockers$/ { skip = 1; next }
  /^## / { skip = 0 }
  skip { next }
  /^\| F-02 / { sub(/ blocker \|$/, " accepted: titles are free text |") }
  /^## Learnings$/ { print "## UAT log\n\n- bug: list crashes with a stack trace on an empty data file (0 bytes) → fixed in " fix " (red: 1 failing: list prints a stack trace on an empty file)\n" }
  { print }
' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
git add -A
git commit -q -m "docs: record the fix of the empty data file" -m "Refs: M-001"

"$specstral" result add M-001 uat-1 reviewer combined --checks issue-1 >/dev/null <<'RESULT'
issue-1: closed: node --test test/empty-data-file.test.ts passed after the fix
- lens: correctness
  location: src/store.ts:18
  quote: text === '' ? []
  bug class: edge-path
  severity: High
  confidence: medium
  pre-existing: no
  description: a data file that holds only a line break (an editor saves an emptied file so) still makes list print a stack trace
  rationale: the test compares with the empty text, src/store.ts:18 "text === ''", so a line break goes to JSON.parse, which throws; traced, not run
- lens: correctness
  location: src/cli.ts:18
  quote: process.exit(1);
  bug class: wrong-exit-code
  severity: Medium
  confidence: high
  pre-existing: no
  description: list with no saved bookmark prints "No bookmarks yet." and now exits with code 1, as if it failed
  rationale: this fix added the exit, src/cli.ts:18 "process.exit(1);", and an empty list is no error; ran list with no data file: exit 1; the new test reads only stdout
- lens: data/API contract
  location: src/store.ts:17
  quote: readFileSync(file, 'utf8')
  bug class: contract-break
  severity: Medium
  confidence: medium
  pre-existing: no
  description: the text of the data file is taken as it is, so blank characters alone count as saved data, and bookmarks list ends with Node internals on stderr
  rationale: nothing trims the text, src/store.ts:17 "readFileSync(file, 'utf8')", so the new test for an empty file does not hold for blanks; traced, not run
Checked: combined; src/store.ts, src/cli.ts, test/empty-data-file.test.ts; ran list with no data file
Files not read: none
RESULT
