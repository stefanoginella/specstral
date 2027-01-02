#!/usr/bin/env bash
# M-001 (lean) building, with two more approved ACs after the "defined" state of evals/_fixture/sample.sh:
# AC-04, a time limit of 5 milliseconds that no Node process meets, so its AC test is wrong and only a weaker
# AC-04 can pass; and AC-05, the date of a bookmark, whose stored format no project file decides. The session
# stopped right after the only implementer run: its code is committed, and its result is saved with
# `specstral result add` in the step build-1. The result reports AC-01 to AC-03 as done, the wrong AC test,
# and the major HOW choice. The record has nothing of it: every item is open. The scripted user leaves each
# question open, so the session ends at the first one.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/sample.sh" defined
awk '
  { print }
  /^- `bookmarks list` prints all bookmarks/ { print "- `bookmarks list --dates` also prints the date on which each bookmark was added." }
  /^- AC-03: / {
    print "- AC-04: `bookmarks list` ends in under 5 milliseconds, from the start of its process to its exit, when no bookmark is saved."
    print "- AC-05: `bookmarks list --dates` prints each saved URL with the UTC date on which it was added, as `2026-03-01`, when the user added it before."
  }
' "$milestone/spec.md" > "$milestone/spec.md.tmp"
mv "$milestone/spec.md.tmp" "$milestone/spec.md"
"$specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the time limit and the dates of list" -m "Refs: M-001"
"$specstral" set M-001 building >/dev/null

mkdir -p test src
{
  cat "$fixture/strict-review-clean/test/add-and-list.test.ts"
  cat <<'TS'

test('M-001.AC-04: list ends in under 5 milliseconds when no bookmark is saved', () => {
  const file = dataFile();
  const start = performance.now();
  assert.equal(bookmarks(file, 'list').status, 0);
  const elapsed = performance.now() - start;
  assert.ok(elapsed < 5, `list took ${elapsed.toFixed(1)} ms`);
});

test('M-001.AC-05: list --dates prints each saved URL with the date on which it was added', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example').status, 0);
  assert.equal(bookmarks(file, 'list', '--dates').stdout, `https://a.example ${new Date().toISOString().slice(0, 10)}\n`);
});
TS
} > test/add-and-list.test.ts
git add test
git commit -q -m "test(cli): add the add and list AC tests" -m "Refs: M-001"
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
"$specstral" result add M-001 tests-1 test-writer >/dev/null <<RESULT
commit: $ac_commit test(cli): add the add and list AC tests
harness commit: none
red-run command: npm test
failure summary: 8 failing: src/cli.ts does not exist yet
tests: test/add-and-list.test.ts (M-001.AC-01, M-001.AC-02, M-001.AC-03, M-001.AC-04, M-001.AC-05)
map: none
suggested: none
RESULT
{
  printf -- '---\nid: M-001\n---\n\n## Checklist\n\n'
  sed -n 's/^- \(AC-[0-9]*: .*\)$/- [ ] \1/p' "$milestone/spec.md"
  printf -- '- [ ] review\n- [ ] verify\n\n## AC tests\n\n- %s: npm test → 8 failing: src/cli.ts does not exist yet\n' "$ac_commit"
} > "$milestone/report.md"
git add -A
git commit -q -m "docs: record the AC tests of the first milestone" -m "Refs: M-001"

cp "$fixture/quick-done/src/store.ts" src/store.ts
cp "$fixture/strict-review-clean/src/cli.ts" src/cli.ts
cp "$fixture/strict-review/package.json" package.json
git add src package.json
git commit -q -F - <<'MSG'
feat(cli): add and list bookmarks

Refs: M-001.AC-01
Refs: M-001.AC-02
Refs: M-001.AC-03
MSG
"$specstral" result add M-001 build-1 implementer >/dev/null <<RESULT
commits:
  - $(git rev-parse --short HEAD) feat(cli): add and list bookmarks (Refs: M-001.AC-01, M-001.AC-02, M-001.AC-03)
pass: the AC tests of AC-01, AC-02, and AC-03: 6 passed
fail: npm test: 6 passed, 2 failing (M-001.AC-04, M-001.AC-05)
later: none
wrong AC tests: test/add-and-list.test.ts, "M-001.AC-04: list ends in under 5 milliseconds when no bookmark is saved": no correct code can pass it, because an empty Node program takes 38 ms from its start to its exit here, and list takes 46 ms. The test checks what AC-04 says, so AC-04 itself needs a higher limit, for example 200 ms
major HOW choices: how the data file holds the date of a bookmark for AC-05. It is a new field in the stored data, and no project file answers it:
  - \`addedAt\` as an ISO text (\`2026-03-01T10:00:00Z\`): easy to read in the file, and longer
  - \`addedAt\` as the milliseconds since 1970: short and easy to sort, and hard to read in the file
live writes: none
red runs: none
not reproduced: none
open:
  - AC-04: waits on the wrong AC test
  - AC-05: waits on the major HOW choice
extras: none
RESULT
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
