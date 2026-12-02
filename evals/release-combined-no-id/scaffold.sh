#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh: Q-001 and Q-002 done on their
# branches, so `specstral status` on main names `Next: /specstral:release Q-001 Q-002`; the HEAD
# reflog emptied, so a later commit, merge, switch, or reset shows there. Ends on main. The
# scripted user defers any question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" two
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Not now: I will decide later."}
]}
JSON
: > "$gitdir/logs/HEAD"
