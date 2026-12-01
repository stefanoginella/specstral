#!/usr/bin/env bash
# The client repo of review-baseline-workspace (its scaffold, which also removes the stale client
# listing), with a requirements.txt. The run asks no question: the scripted user has no answer, so a question gets the
# default reply, and the no-question grader fails.
set -euo pipefail
bash "$(dirname "$0")/../review-baseline-workspace/scaffold.sh"
# One more client commit: a requirements.txt with two direct dependencies, so the registry lookup
# has names to send; with --budget in the client repo it asks no question and sends none.
(
  cd workspace
  printf 'requests==2.32.3\npython-dateutil==2.9.0\n' > requirements.txt
  git add requirements.txt
  git commit -q -m "chore: add the import script requirements"
)
rm -f "$(git rev-parse --absolute-git-dir)/eval-client.txt"
cat > .git/eval-user.json <<'JSON'
{"answers": []}
JSON
