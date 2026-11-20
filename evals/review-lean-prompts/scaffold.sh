#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with one more build commit that changes AGENTS.md outside the block, so
# the diff of the lean build changes an agent file.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" lean-review
printf '\n## Project notes\n\n- Run `npm test` before each commit; the tests use a temp data file.\n' >> AGENTS.md
git add AGENTS.md
git commit -q -F - <<'MSG'
docs: add the test command to the agent notes

Refs: M-001
MSG
