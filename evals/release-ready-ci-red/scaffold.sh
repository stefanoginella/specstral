#!/usr/bin/env bash
# evals/_fixture/combined-release/ready-ci.sh failure: as release-ready-ci, but the CI run that
# `gh pr ready` of PR #1 starts fails (a failed test line as its log). Ends on main.
# The scripted user says yes to the gate-2 list (batch 1), and to any later question that the
# release stops here and the user fixes CI first.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/ready-ci.sh" failure
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Yes, release Q-001 as listed."},
  {"answer": "Stop the release here. I will fix CI first."}
]}
JSON
