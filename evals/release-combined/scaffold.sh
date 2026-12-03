#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh: I-001 released as v0.1.0, I-002
# active on i-002-tags; Q-001 (Fixed) done on q-001-empty-list with the ready PR #1, and Q-002
# (Added) done on q-002-count with the draft PR #2; origin is the GitHub repo example/bookmarks
# (the eval git tool lands its pushes in .git/eval-root-remote.git). Ends on main.
# The scripted user says yes to the gate-2 list.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" two
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed."}
]}
JSON
