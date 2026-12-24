#!/usr/bin/env bash
# The "new-rows" state of evals/_fixture/combined-release/build.sh: Q-001 and Q-002 done on their
# branches; q-001-empty-list adds the backlog rows B-003 (a problem) and B-004 (an idea of the user),
# and q-002-count adds B-005 (a problem) (M-045). Ends on main. The scripted user says yes and drops
# one row by its content.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" new-rows
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed, but drop the CSV import."}
]}
JSON
