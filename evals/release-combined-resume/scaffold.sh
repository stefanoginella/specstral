#!/usr/bin/env bash
# The "resume" state of evals/_fixture/combined-release/build.sh: the combined release of Q-001 and
# Q-002 stopped after its release commit: release-q-001-q-002 with the merge of each quick branch
# and `chore: release v0.2.0` (both quicks released, one Refs: trailer each), pushed, with the
# release PR #3 open and ready, whose merge GitHub refused once; the quick PRs #1 (ready) and #2
# (draft) open; the HEAD reflog emptied, so a new commit shows there. Ends on the release branch.
# The scripted user says yes to the list of the remaining steps.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" resume
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, go on with the remaining steps."}
]}
JSON
: > "$gitdir/logs/HEAD"
