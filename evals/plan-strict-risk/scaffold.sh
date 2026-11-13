#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), and the
# scripted user: skip an explore and research; "use your recommendations" at
# batch 3, so the split question shows the proposed rigors.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "research", "answer": "Not needed"},
  {"batch": 3, "answer": "Use your recommendations for the rest"}
]}
JSON
