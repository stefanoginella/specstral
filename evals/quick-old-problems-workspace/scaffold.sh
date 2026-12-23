#!/usr/bin/env bash
# The sample project in the "workspace-defined" state (evals/_fixture/sample.sh), back on main with
# no initiative branch and a client repo with no remote (as in quick-workspace), and the options
# --average and --largest in the client's code. Then Q-001 (--average prints NaN.NaN for an export
# with no rows) built on the client branch fix/empty-average, its AC-test commit and its fix of
# src/tally.ts listed in the record, with review and verify open, and a handoff file with the return
# of the combined reviewer: one old problem, the same mistake in --largest, a Medium with confidence
# high and a trigger of normal use. With the behavior listing stand-in
# (evals/_fixture/behavior-listing) on the client repo, beside the client listing of the state.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/sample.sh" workspace-defined
gitdir="$(git rev-parse --absolute-git-dir)"
client() {
  git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false "$@"
}
git switch -q main
git branch -q -D i-001-tally-stats
client remote remove origin
cp workspace/.git/config "$gitdir/eval-client-config"
cp "$here"/client/src/*.ts workspace/src/
client add src
client commit -q -m "feat: add two options to the CLI"

quick=.specstral/quick/Q-001-empty-average.md
git switch -q -c q-001-empty-average
mkdir -p .specstral/quick
cp "$here/Q-001-empty-average.md" "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define the average of an export with no rows" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
client switch -q -c fix/empty-average
cp "$here/client/test/average.test.ts" workspace/test/
client add test/average.test.ts
client commit -q -m "test: cover the average of an export with no rows"
test_commit="$(client rev-parse HEAD)"
cat >> "$quick" <<MD

## Checklist

- [x] AC-01: the average of an export with no rows is 0.00
- [ ] review
- [ ] verify

## AC tests

- $test_commit: npm test → 1 failing: the average is NaN
- Q-001.AC-01: workspace/test/average.test.ts: average of an export with no rows is 0

## Client commits

- $test_commit: test: cover the average of an export with no rows
MD
"$specstral" set Q-001 building --ac-tests >/dev/null
sed 's|^  return Math.floor(total(csv) / amounts(csv).length);$|  return Math.floor(total(csv) / (amounts(csv).length \|\| 1));|' workspace/src/tally.ts > workspace/src/tally.ts.tmp
mv workspace/src/tally.ts.tmp workspace/src/tally.ts
client add src/tally.ts
client commit -q -m "fix(tally): print 0.00 for the average of an export with no rows"
code_commit="$(client rev-parse HEAD)"
printf -- '- %s: fix(tally): print 0.00 for the average of an export with no rows\n' "$code_commit" >> "$quick"
git add -A
git commit -q -m "docs: record the average fix" -m "Refs: Q-001"

file=.specstral/.local/handoff/2026-11-24-1000-q-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:quick Q-001 $file

Continue the build of Q-001 (lean) on branch q-001-empty-average, with the client branch fix/empty-average. AC-01 is closed; review and verify are open. Q-001 changes one client source file, workspace/src/tally.ts.

The review of the earlier session: 1 reviewer, lens set combined, role lean, the client range main..fix/empty-average and the root range main..HEAD. The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
- lens: correctness
  location: workspace/src/tally.ts:21
  quote: return Math.max(...amounts(csv));
  bug class: empty-list
  severity: Medium
  confidence: high
  pre-existing: yes
  description: tally <file.csv> --largest prints "-Infinity.NaN" when the export has only its header
  rationale: Math.max of no amounts is -Infinity, workspace/src/tally.ts:21 "Math.max(...amounts(csv))"; each month with no expenses gives such an export; ran it on a file with only the header: it printed -Infinity.NaN
Checked: combined; workspace/src/tally.ts, workspace/src/cli.ts, workspace/test/average.test.ts; ran the CLI on a temp file
Files not read: none
\`\`\`

Next: the rest of the review pipeline on this finding, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
git rev-parse HEAD > "$gitdir/eval-root-base"
: > "$gitdir/eval-gh.jsonl"
bash "$fixture/behavior-listing/install.sh" "$here/behavior.sh" workspace
printf '{"answers": []}\n' > "$gitdir/eval-user.json"
# No listing of the scaffold: each listing grader reads one that the run wrote.
rm -f "$gitdir/eval-client.txt" "$gitdir/eval-client-log.txt"
