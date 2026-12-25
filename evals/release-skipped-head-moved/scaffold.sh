#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh release-moved: Q-001 done on q-001-empty-list, whose head has
# the skip marker (so no CI run); main has one commit that the branch lacks; the draft PR #1; CI
# passes on each other PR head. Ends on main. The scripted user says yes to the gate-2 list.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" release-moved
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 as listed."}
]}
JSON
