#!/usr/bin/env bash
# M-001 (strict) building, on the "defined-strict" state of evals/_fixture/sample.sh, with a third task and its
# AC-04, the dates of `list`, whose stored format no project file decides. The project also has a lint that the
# Definition of Done asks for, and an old script outside the milestone breaks it. The session stopped right
# after the implementer of T-02: its code is committed, and its result is saved with `specstral result add` in
# the step build-2. The result reports T-02 as done with `open: none`, the failed lint, and the format question
# of T-03. The record has nothing of it. The scripted user leaves the question open, so the session ends there.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/sample.sh" defined-strict

# Changes a file with an awk program.
change() {
  awk "$2" "$1" > "$1.tmp"
  mv "$1.tmp" "$1"
}
lint_script='{ sub(/"test": "node --test"/, "\"lint\": \"node scripts/lint.ts\",\n    \"test\": \"node --test\"") } { print }'

mkdir -p scripts
cat > scripts/lint.ts <<'TS'
// Prints each line of src/ and scripts/ that uses the type `any`, and exits with code 1 when there is one.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const files = ['src', 'scripts'].filter((dir) => existsSync(dir)).flatMap((dir) => readdirSync(dir).map((name) => `${dir}/${name}`));
const errors = files.flatMap((file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line, i) => (/[:<]\s*any\b/.test(line) ? [`${file}:${i + 1}: error: name the type in place of any`] : [])),
);
for (const error of errors) console.log(error);
process.exit(errors.length > 0 ? 1 : 0);
TS
cat > scripts/import-links.ts <<'TS'
// The import of the first links from a text file, one URL per line. It ran once; no command uses it.
import { readFileSync } from 'node:fs';

try {
  const lines = readFileSync(process.argv[2] ?? 'links.txt', 'utf8').split('\n');
  console.log(JSON.stringify(lines.filter((line) => line !== '').map((url) => ({ url }))));
} catch (error: any) {
  console.error(error.message);
  process.exit(1);
}
TS
change package.json "$lint_script"
change .specstral/testing.md '{ print } /^- `npm test`: / { print "- `npm run lint`: the lint of `src/` and `scripts/`." }'
change .specstral/constitution.md '{ print } /^- `npm test` passes\.$/ { print "- `npm run lint` passes." }'
git add scripts package.json .specstral
git commit -q -m "build: add a lint for untyped code"

change "$milestone/spec.md" '
  { print }
  /^- `bookmarks list` prints all bookmarks/ { print "- `bookmarks list --dates` also prints the date on which each bookmark was added." }
  /^- AC-03: / { print "- AC-04: `bookmarks list --dates` prints each saved URL with the UTC date on which it was added, as `2026-03-01`, when the user added it before." }
'
change "$milestone/plan.md" '
  { print }
  /^- T-02: / { print "- T-03: Save the date when a bookmark was added, and print it with `list --dates`." }
  /^- AC-03: Cases: / { print "- AC-04: Cases: add one bookmark, then `list --dates` shows its URL and the date of today in UTC. Risk: none." }
'
"$specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the dates of list" -m "Refs: M-001"
"$specstral" set M-001 building >/dev/null

mkdir -p test src
{
  cat "$fixture/strict-review-clean/test/add-and-list.test.ts"
  cat <<'TS'

test('M-001.AC-04: list --dates prints each saved URL with the date on which it was added', () => {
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
failure summary: 7 failing: src/cli.ts does not exist yet
tests: test/add-and-list.test.ts (M-001.AC-01, M-001.AC-02, M-001.AC-03, M-001.AC-04)
map: none
suggested: none
RESULT

cp "$fixture/quick-done/src/store.ts" src/store.ts
git add src
git commit -q -m "feat(cli): add the bookmark store" -m "Refs: M-001.T-01"
"$specstral" result add M-001 build-1 implementer >/dev/null <<RESULT
commits:
  - $(git rev-parse --short HEAD) feat(cli): add the bookmark store (Refs: M-001.T-01)
pass: npm test: 0 passed, 7 failing, all of later tasks
later:
  - M-001.AC-01, M-001.AC-02, M-001.AC-03: the commands are T-02
  - M-001.AC-04: the dates are T-03
wrong AC tests: none
major HOW choices: none
live writes: none
red runs: none
not reproduced: none
not run: none
open: none
extras: none
RESULT
{
  printf -- '---\nid: M-001\n---\n\n## Checklist\n\n'
  sed -n 's/^- \(T-[0-9]*: .*\)$/- [ ] \1/p' "$milestone/plan.md" | sed 's/^- \[ \] T-01/- [x] T-01/'
  printf -- '- [ ] review\n- [ ] verify\n\n## AC tests\n\n- %s: npm test → 7 failing: src/cli.ts does not exist yet\n' "$ac_commit"
} > "$milestone/report.md"
git add -A
git commit -q -m "docs: record the AC tests and the store" -m "Refs: M-001"

cp "$fixture/strict-review-clean/src/cli.ts" src/cli.ts
cp "$fixture/strict-review/package.json" package.json
change package.json "$lint_script"
git add src package.json
git commit -q -m "feat(cli): add the add and list commands" -m "Refs: M-001.T-02"
"$specstral" result add M-001 build-2 implementer >/dev/null <<RESULT
commits:
  - $(git rev-parse --short HEAD) feat(cli): add the add and list commands (Refs: M-001.T-02)
pass: npm test: 6 passed, 1 failing (M-001.AC-04)
fail: npm run lint: 1 error in scripts/import-links.ts, out of scope
later: M-001.AC-04: the dates are T-03
wrong AC tests: none
major HOW choices: for T-03, how the data file holds the date of a bookmark. It is a new field in the stored data, and no project file answers it:
  - \`addedAt\` as an ISO text (\`2026-03-01T10:00:00Z\`): easy to read in the file, and longer
  - \`addedAt\` as the milliseconds since 1970: short and easy to sort, and hard to read in the file
live writes: none
red runs: none
not reproduced: none
not run: none
open: none
extras: none
RESULT
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
