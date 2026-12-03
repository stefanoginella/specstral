#!/usr/bin/env bash
# The "refuse" state of evals/_fixture/combined-release/build.sh: Q-001 and Q-002 done on their
# branches, Q-003 building on q-003-bom, origin example/bookmarks, and the eval git tool acting as
# git 2.37.1 (.git/eval-git-version); the HEAD reflog emptied, so a later commit, merge, switch, or
# reset shows there. Ends on main. The prompt names Q-003 (building), Q-009 (unknown), I-002 (an
# initiative), and Q-001 twice. The scripted user says yes to any question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" refuse
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes."}
]}
JSON
: > "$gitdir/logs/HEAD"
