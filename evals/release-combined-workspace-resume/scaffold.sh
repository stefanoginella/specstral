#!/usr/bin/env bash
# The "resume" state of evals/_fixture/workspace-combined-release/build.sh: the combined release
# of Q-001 and Q-002 stopped at the client PR merge, which GitHub refused once: the client release
# branch release/quoted-amounts-sample-export with the merge of each fix branch and the client
# release commit `chore: release v1.5.0`, pushed, with the ready client release PR #4; the root
# release commit `chore: release v0.1.0` (both quicks released, the client release commit and the
# client-merge D-01 row in each Q-###.md) on release-q-001-q-002, merged into main; no tag in
# either repo. Both repos on main, both HEAD reflogs emptied.
# The scripted user says yes to the list of the remaining steps.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-combined-release/build.sh" resume
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, go on with the remaining steps."}
]}
JSON
