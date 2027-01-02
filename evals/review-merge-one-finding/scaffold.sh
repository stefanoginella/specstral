#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh), whose session stopped after both
# reviewers of the first review saved their results with `specstral result add` at the last commit. The combined
# reviewer saved F-01 (the planted AC-02 message miss) and F-02, whose quote is in no line of its file at both
# tries, so it is rejected. The documentation quality reviewer reported F-01 again, so the list has an `again:` line
# for it: only one finding is left. The record has no row for them yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
bash "$here/../_fixture/sample.sh" lean-review

result=$(
  cat <<'RESULT'
- lens: spec/intent
  location: src/cli.ts:13
  quote: fail(USAGE)
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: AC-02 asks for "invalid URL" on stderr for a URL without a scheme; this path prints the usage line
  rationale: add() calls fail(USAGE) when the URL test fails, src/cli.ts:13 "fail(USAGE)"; ran add a.example on a temp data file: exit 1, and stderr holds the usage line
- lens: correctness
  location: src/store.ts:24
  quote: appendFileSync(file, line)
  bug class: data-loss
  severity: Medium
  confidence: medium
  pre-existing: no
  description: a save that stops in the middle leaves half a line in the data file
  rationale: the save appends to the data file in place; traced, not run
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add on a temp data file
Files not read: none
RESULT
)
combined=("$specstral" result add M-001 review-1 reviewer combined)
# The first try with a wrong quote is refused, and the second one is saved with the finding rejected.
if "${combined[@]}" <<< "$result" >/dev/null 2>&1; then
  echo "the wrong quote of F-02 was found" >&2
  exit 1
fi
"${combined[@]}" <<< "$result" >/dev/null

"$specstral" result add M-001 review-1 reviewer 'documentation quality' >/dev/null <<'RESULT'
- lens: documentation quality
  location: src/cli.ts:13
  quote: fail(USAGE)
  bug class: ac-not-met
  severity: Medium
  confidence: medium
  pre-existing: no
  description: a user who leaves out the scheme reads the usage line, and no text says that the URL is wrong, as AC-02 promises
  rationale: the branch for a wrong URL prints the usage text, src/cli.ts:13 "fail(USAGE)"; traced, not run
Checked: documentation quality; src/cli.ts, .specstral/architecture.md; no runs
Files not read: none
RESULT
