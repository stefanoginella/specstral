#!/usr/bin/env bash
# The "mixed" state of evals/_fixture/workspace-combined-release/build.sh: workspace mode, the root
# with no remote; the client repo released at v1.4.2; I-001 tally-stats done and active; Q-001
# quoted amounts (Fixed) done on q-001-quoted-amounts, its client branch fix/quoted-amounts with 2
# client commits and the draft PR #2; Q-002 unlink docs (Fixed) done on q-002-unlink-docs, which
# changes only the root .specstral/architecture.md (no client commit), its client branch
# fix/unlink-docs at the client main with no commit of its own. Both repos on main.
# The scripted user says yes to the gate-2 list, the client merge included.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-combined-release/build.sh" mixed
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed, the client release included: merge the client PR, tag the client, and make the client GitHub release."}
]}
JSON
