#!/usr/bin/env bash
# The client repo of review-baseline-workspace (its scaffold, which also removes the stale client
# listing). The run asks no question: the scripted user has no answer, so a question gets the
# default reply, and the no-question grader fails.
set -euo pipefail
bash "$(dirname "$0")/../review-baseline-workspace/scaffold.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": []}
JSON
