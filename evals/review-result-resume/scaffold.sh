#!/usr/bin/env bash
# The sample project in the "strict-review" state (evals/_fixture/sample.sh),
# whose session stopped in the middle of the first review: the results of every
# reviewer but the security one are saved with `specstral result add` at the last
# commit. The spec/intent reviewer saved F-01 (the planted AC-02 message miss),
# the correctness reviewer F-02 (a byte order mark), and the others no finding.
# The record has no row for them yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
bash "$here/../_fixture/sample.sh" strict-review

add() {
  "$specstral" result add M-001 review-1 reviewer "$1" >/dev/null
}

add 'spec/intent' <<'RESULT'
- lens: spec/intent
  location: src/cli.ts:13
  quote: fail(USAGE)
  bug class: ac-not-met
  severity: High
  confidence: high
  pre-existing: no
  description: AC-02 asks for "invalid URL" on stderr for a URL without a scheme; this path prints the usage line
  rationale: add() calls fail(USAGE) when the URL test fails, src/cli.ts:13 "fail(USAGE)"; ran add a.example on a temp data file: exit 1, and stderr holds the usage line
Checked: spec/intent; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

add correctness <<'RESULT'
- lens: correctness
  location: src/store.ts:18
  quote: JSON.parse(text)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: a data file that starts with a byte order mark (saved by a Windows editor) makes list and add fail with a JSON error
  rationale: readFileSync keeps the byte order mark and JSON.parse rejects it, src/store.ts:18 "JSON.parse(text)"; ran list on such a file: exit 1 with a JSON error
Checked: correctness; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

for lens in simplicity 'test quality' performance 'data/API contract' 'documentation quality'; do
  add "$lens" <<RESULT
No findings.
Checked: $lens; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
RESULT
done
