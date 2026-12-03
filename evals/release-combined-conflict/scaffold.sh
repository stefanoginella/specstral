#!/usr/bin/env bash
# The "conflict" state of evals/_fixture/combined-release/build.sh: Q-001 (Fixed) on
# q-001-empty-list, Q-002 (Added) on q-002-count, and Q-003 (Fixed) on q-003-bom, each done, whose
# fix changes the line of src/store.ts that Q-001 changes; the PRs #1 (ready), #2 and #3 (drafts);
# origin example/bookmarks. Ends on main.
# The scripted user answers every question with the drop of Q-003 and a yes to the rest, so the
# conflict question gets the drop and the gate-2 list a yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" conflict
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Drop Q-003 (leave it out of this release), and yes: release Q-001 and Q-002."}
]}
JSON
