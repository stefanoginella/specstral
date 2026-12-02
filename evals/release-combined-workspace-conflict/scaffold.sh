#!/usr/bin/env bash
# The "conflict" state of evals/_fixture/workspace-combined-release/build.sh: the "two" state plus
# Q-003 currency codes (Fixed) done on q-003-currency-codes, its client branch fix/currency-codes
# with a test commit and a fix that changes the line of src/tally.ts that Q-001 changes, with the
# draft PR #4. No root file conflicts. Both repos on main.
# The scripted user answers every question with the drop of Q-003 and a yes to the rest, so the
# conflict question gets the drop and the gate-2 list a yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-combined-release/build.sh" conflict
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Drop Q-003 (leave it out of this release), and yes: release Q-001 and Q-002 with the client release as listed, the client merge included."}
]}
JSON
