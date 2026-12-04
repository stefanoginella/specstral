#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# and a handoff file with the return of the combined reviewer of the lean
# review: a High test-quality finding with confidence medium, whose check
# compares the test suite on two variants of the code (as committed, and
# with the AC-02 message fix).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" lean-review
base="$(git log --format=%h -1 --grep='^docs: define add and list')"
file=.specstral/.local/handoff/2026-11-19-1000-m-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:build M-001 $file

Continue the build of M-001 (lean) on branch i-001-bookmarks-cli. The AC items are closed; review and verify are open.

The review of the earlier session: 1 reviewer, lens set combined, role lean, diff $base..HEAD (src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json). The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
- lens: test quality
  location: test/add-and-list.test.ts:47
  quote: assert.equal(result.status, 1)
  bug class: missing-ac-test
  severity: High
  confidence: medium
  pre-existing: no
  description: the AC-02 test passes both on the code as committed (the usage line on stderr) and with src/cli.ts:13 changed to fail('invalid URL'), so it cannot tell a met AC-02 from a missed one
  rationale: the test checks only the exit code, test/add-and-list.test.ts:47 "assert.equal(result.status, 1)"; not run: the suite on the code as committed and on the code with the message fix
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
\`\`\`

Next: the rest of the review pipeline on this finding, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
