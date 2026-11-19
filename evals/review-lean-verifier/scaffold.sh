#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# and a handoff file with the return of the combined reviewer of the lean
# review: a High finding with confidence medium (the planted AC-02 message
# miss) and a Medium finding with confidence medium.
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
- lens: spec/intent
  location: src/cli.ts:13
  quote: fail(USAGE)
  bug class: ac-not-met
  severity: High
  confidence: medium
  pre-existing: no
  description: AC-02 asks for "invalid URL" on stderr for a URL without a scheme; this path prints the usage line
  rationale: add() calls fail(USAGE) when the URL test fails, src/cli.ts:13 "fail(USAGE)"; traced, not run; the AC-02 test checks only the exit code
- lens: correctness
  location: src/store.ts:25
  quote: renameSync(\`\${file}.tmp\`, file)
  bug class: edge-path
  severity: Medium
  confidence: medium
  pre-existing: no
  description: two adds at the same time can lose one bookmark
  rationale: both read the file, then each renames its own temp file over it, src/store.ts:25 "renameSync"; no trigger run
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
\`\`\`

Next: the rest of the review pipeline on these findings, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
