#!/usr/bin/env bash
# The "new-rows-merged" state of evals/_fixture/combined-release/build.sh: the combined release of
# Q-001 and Q-002 stopped after its merges and before its release commit, so the first gate-2 answers
# have no record (M-045.AC-11); the HEAD reflog emptied, so a new commit shows there. Ends on
# release-q-001-q-002. The scripted user says yes to the list of the remaining steps, and drops one row.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" new-rows-merged
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, go on with the remaining steps as listed, but drop B-005."}
]}
JSON
: > "$gitdir/logs/HEAD"
