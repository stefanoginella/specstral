#!/usr/bin/env bash
# evals/_fixture/combined-release/ready-ci.sh success: Q-001 done on q-001-empty-list with the draft
# PR #1, Q-002 done on q-002-count, I-002 active on i-002-tags; origin the GitHub repo
# example/bookmarks (pushes in .git/eval-root-remote.git), whose workflow CI runs only on
# ready_for_review, and `gh pr ready` of PR #1 starts one passed CI run. Ends on main.
# The scripted user says yes to the gate-2 list.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/ready-ci.sh" success
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 as listed."}
]}
JSON
