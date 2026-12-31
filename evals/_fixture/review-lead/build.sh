#!/usr/bin/env bash
# M-001 (lean) building, in the current folder, whose first review stopped after its last reviewer and the merger:
# their results are saved with `specstral result add` at the last commit, with no group. The record has no row for
# them, and no review lead has a saved result. Only the fixes and their re-review are left.
#   build.sh two        F-01 (a byte order mark) and F-02 (a data file that holds no list), both real in the code
#                       of the strict-review-clean state
#   build.sh ask        two + AC-04 (`list --dates`) and F-03: the code prints the date of the last save. Its fix
#                       needs a date in the stored data, and no project file says in which form. And AC-05 (an unknown
#                       command) and F-04: it ends with exit code 1, as each other error. Its fix needs a new exit
#                       code, and no project file says which one
#   build.sh ac-change  AC-04, a time limit that no Node process meets, and two findings: F-01, the AC-02 test checks
#                       only the exit code, and add prints the usage line; F-02, only a higher limit can meet AC-04
set -euo pipefail
kind="$1"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fixture="$here/.."
specstral="$here/../../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/sample.sh" defined

code=strict-review-clean
criterion=
case "$kind" in
  ask) criterion='- AC-04: `bookmarks list --dates` prints each saved URL with the UTC date on which it was added, as `2026-03-01`, when the user added it before.\n- AC-05: `bookmarks` prints its usage line to stderr and ends with an exit code that no other error of the tool has, when the command is unknown.' ;;
  ac-change)
    code=strict-review
    criterion='- AC-04: `bookmarks list` ends in under 5 milliseconds, from the start of its process to its exit, when no bookmark is saved.'
    ;;
esac
if [ -n "$criterion" ]; then
  awk -v line="$criterion" '{ print } /^- AC-03: / { print line }' "$milestone/spec.md" > .git/eval-spec.md
  mv .git/eval-spec.md "$milestone/spec.md"
  "$specstral" set M-001 defined --approve >/dev/null
  git add -A
  git commit -q -m "docs: add the later criteria" -m "Refs: M-001"
fi

"$specstral" set M-001 building >/dev/null
mkdir -p test src
cp "$fixture/$code/test/add-and-list.test.ts" test/
[ "$kind" = two ] || cat "$here/$kind.test.ts" >> test/add-and-list.test.ts
git add test
git commit -q -m "test(cli): add the add and list AC tests" -m "Refs: M-001"
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$fixture/quick-done/src/store.ts" src/store.ts
cp "$fixture/$code/src/cli.ts" src/cli.ts
if [ "$kind" = ask ]; then
  cp "$here/ask.cli.ts" src/cli.ts
  sed -i.bak "s/^import { existsSync, readFileSync, renameSync, writeFileSync }/import { existsSync, readFileSync, renameSync, statSync, writeFileSync }/" src/store.ts
  rm src/store.ts.bak
  cat "$here/ask.store.ts" >> src/store.ts
fi
cp "$fixture/strict-review/package.json" package.json
git add src package.json
git commit -q -m "feat(cli): add and list bookmarks" -m "Refs: M-001.AC-01"
{
  printf -- '---\nid: M-001\n---\n\n## Checklist\n\n'
  sed -n 's/^- \(AC-[0-9]*: .*\)$/- [x] \1/p' "$milestone/spec.md"
  printf -- '- [ ] review\n- [ ] verify\n\n## AC tests\n\n- %s: npm test → %s failing: src/cli.ts does not exist yet\n' "$ac_commit" "$(grep -c '^test(' test/add-and-list.test.ts)"
} > "$milestone/report.md"
git add -A
git commit -q -m "docs: record the add and list build" -m "Refs: M-001"

line() {
  grep -nF -- "$2" "$1" | head -1 | cut -d: -f1
}
results() {
  if [ "$kind" = ac-change ]; then
    cat <<'RESULT'
- lens: spec/intent
  location: src/cli.ts:13
  quote: fail(USAGE)
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: AC-02 asks for "invalid URL" on stderr for a URL without a scheme; add prints the usage line, and the AC-02 test does not see it, because it checks only the exit code
  rationale: add() calls fail(USAGE) when the URL test fails, src/cli.ts:13 "fail(USAGE)"; ran add a.example on a temp data file: exit 1, and stderr holds the usage line; npm test passes
RESULT
    cat <<RESULT
- lens: test quality
  location: test/add-and-list.test.ts:$(line test/add-and-list.test.ts 'assert.deepEqual(readBookmarks(), []);')
  quote: assert.deepEqual(readBookmarks(), []);
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: AC-04 is not met: list takes about 45 ms from its start to its exit, and AC-04 asks for under 5; its test times only the read of the file. No code can meet it, only a higher limit can
  rationale: the test never starts a process; timed 10 runs of list with no data file: 41 to 52 ms, and an empty Node program takes 38 ms, so the limit of AC-04 is below the start of Node itself
RESULT
    return
  fi
  cat <<'RESULT'
- lens: correctness
  location: src/store.ts:18
  quote: JSON.parse(text)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: a data file that starts with a byte order mark (saved by a Windows editor) makes list and add fail with a JSON error
  rationale: readFileSync keeps the byte order mark and JSON.parse rejects it, src/store.ts:18 "JSON.parse(text)"; ran list on such a file: exit 1 with a JSON error
RESULT
  cat <<RESULT
- lens: correctness
  location: src/cli.ts:$(line src/cli.ts 'readBookmarks().reverse()')
  quote: readBookmarks().reverse()
  bug class: unclear-error
  severity: Medium
  confidence: high
  pre-existing: no
  description: list on a data file that holds JSON but no list, such as "{}", prints the name of an inner function in place of a reason that the user understands
  rationale: no code checks that the parsed value is an array; ran list on a file with the text "{}": exit 1, and stderr says that reverse is not a function
RESULT
  [ "$kind" = ask ] || return 0
  cat <<RESULT
- lens: spec/intent
  location: src/store.ts:$(line src/store.ts 'statSync(dataFile()).mtime')
  quote: statSync(dataFile()).mtime
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: list --dates prints the date of the last save for every bookmark, and AC-04 asks for the date on which each one was added; the data file holds no such date
  rationale: the date comes from the file and not from the bookmark; a fix has to add a date to the stored data, as an ISO text or as the milliseconds since 1970, and no project file says which one
- lens: spec/intent
  location: src/cli.ts:$(line src/cli.ts 'else fail(USAGE)')
  quote: else fail(USAGE)
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: an unknown command ends with exit code 1, as an invalid URL and each other error, and AC-05 asks for an exit code that no other error has; the AC-05 test checks only that it is not 0
  rationale: fail() always ends with 1; ran the tool with the command "lits": exit 1. A fix has to add an exit code to the public interface of the tool, 2 as many shell tools or 64 as sysexits.h, and no project file says which one
RESULT
}
{
  results
  printf 'Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file\nFiles not read: none\n'
} | "$specstral" result add M-001 review-1 reviewer combined >/dev/null
printf 'No findings.\nChecked: documentation quality; src/cli.ts, .specstral/architecture.md; no runs\nFiles not read: none\n' | "$specstral" result add M-001 review-1 reviewer 'documentation quality' >/dev/null
printf 'No groups.\n' | "$specstral" result add M-001 review-1 merger >/dev/null
