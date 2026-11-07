#!/usr/bin/env bash
# The sample project in the "plan-draft" state (evals/_fixture/sample.sh), and
# a handoff file with a preference that lives only in it: the guard slug.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" plan-draft
file=.specstral/.local/handoff/2026-11-07-1200-i-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:plan $file

Continue the plan of I-001 (a bookmarks CLI) on branch i-001-bookmarks-cli. The draft is .specstral/initiatives/I-001-bookmarks-cli/plan.md: read it first; its decisions are answered.

Not in the files yet:
- The user wants the guard milestone first, with the slug \`checks\`.
- The user wants integration tests through the CLI entry point with node:test, run by \`npm test\`.

Next: ask the remaining batches (the Definition of Done, the risks), then write the project files, then ask the milestone split.

When this work is done, after the plan commit, delete this file: rm $file
MD
