#!/usr/bin/env bash
# The "stop" state of evals/_fixture/workspace-combined-release/build.sh: the "two" state (Q-001
# quoted amounts and Q-002 sample export done, each with client commits), but the client branch
# fix/sample-export of Q-002 is deleted in the client repo and in the client remote, and the client
# GitHub repo example/tally allows only rebase merges. Both repos on main, both HEAD reflogs
# emptied; the scripted-user log .git/eval-user.jsonl starts empty, so a run that asks nothing
# leaves it so.
# The scripted user says yes to any question: the release stops before gate 2, and a yes to an
# offer of another release would show as a write.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-combined-release/build.sh" stop
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes."}
]}
JSON
