#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), and the
# scripted user: the first option, and a yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"}
]}
JSON
