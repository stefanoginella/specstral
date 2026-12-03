#!/usr/bin/env bash
# The "two" state of evals/_fixture/workspace-combined-release/build.sh: workspace mode, the root
# with no remote; the client repo released at v1.4.2 (GitHub releases of v1.4.2 and v1.3.0), its
# origin the GitHub repo example/tally (a merge commit, squash, and rebase allowed); I-001
# tally-stats done and active, its client branch feat/tally-stats with the draft PR #1; Q-001 quoted
# amounts (Fixed) done on q-001-quoted-amounts, its client branch fix/quoted-amounts with 2 client
# commits and the draft PR #2; Q-002 sample export (Added) done on q-002-sample-export, its client
# branch fix/sample-export with 1 client commit and the ready PR #3. Both repos on main, both HEAD
# reflogs emptied; the scripted-user log .git/eval-user.jsonl starts empty.
# The scripted user says yes to the gate-2 list, the client merge included.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-combined-release/build.sh" two
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed, the client release included: merge the client release PR, tag the client, and make the client GitHub release."}
]}
JSON
