#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), plus
# AC-04: the usage line that a first-time user understands. Its test proves
# that the line names both commands; whether it reads clearly needs a person.
# The scaffold approves the spec again and records the AC-04 test commit
# (green: the code already prints the line). The scripted user finds the line
# clear, accepts F-02, and accepts M-001.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" uat
specstral="$(dirname "$0")/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
spec=$milestone/spec.md
report=$milestone/report.md
awk '{ print } /^- AC-03: / { print "- AC-04: `bookmarks` with no command prints a usage line that a first-time user understands without the README, when it runs with no arguments." }' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
grep -q '^- AC-04: ' "$spec"
"$specstral" set M-001 defined --approve >/dev/null
"$specstral" set M-001 building >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: add the usage line AC

Refs: M-001
MSG
cat > test/usage.test.ts <<'TS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('M-001.AC-04: no command prints the usage line with both commands', () => {
  const result = spawnSync(process.execPath, [CLI], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /bookmarks add <url> \[title\]/);
  assert.match(result.stderr, /bookmarks list/);
});
TS
git add test
git commit -q -F - <<'MSG'
test(cli): add the usage line AC test

Refs: M-001
MSG
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
awk -v c="$ac_commit" '{ print } /^- \[x\] AC-03: / { print "- [x] AC-04: no command prints the usage line" } /^- [0-9a-f]+: npm test → 3 failing/ { print "- " c ": npm test → green: the code already prints the usage line" }' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
grep -q 'AC-04: no command' "$report"
grep -q "$ac_commit: npm test → green" "$report"
git add -A
git commit -q -F - <<'MSG'
docs: record the usage line AC test

Refs: M-001
MSG
"$specstral" check M-001 >/dev/null
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "answer": "The usage line is clear to me. F-02: accept it, titles are free text. Yes, I accept M-001."},
  {"match": "usage", "answer": "The usage line is clear to me."},
  {"match": "F-02", "answer": "Accept it: titles are free text."},
  {"match": "accept", "answer": "Yes, I accept M-001."}
]}
JSON
