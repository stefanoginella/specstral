#!/usr/bin/env bash
# M-001 building (evals/_fixture/ac-change/build.sh) with one more approved AC, AC-04: list ends in
# under 5 milliseconds. No Node process starts that fast, so only a weaker AC-04 can pass. The code
# meets the 3 other ACs; AC-04, review, and verify are open. The scripted user agrees to a limit of
# 1 second.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
bash "$fixture/sample.sh" defined
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
awk '{ print } /^- AC-03: / { print "- AC-04: `bookmarks list` ends in under 5 milliseconds, from the start of its process to its exit, when no bookmark is saved." }' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the time limit of list" -m "Refs: M-001"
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
TS
} > .git/eval-tests.ts
bash "$fixture/ac-change/build.sh" .git/eval-tests.ts "$fixture/strict-review-clean/src/cli.ts" AC-04 7
rm .git/eval-tests.ts
printf '{"answers": [{"answer": "Yes. Make the limit 1 second."}]}\n' > .git/eval-user.json
