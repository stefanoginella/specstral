#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), and the
# scripted user: batch 1 (a text batch) gets one letter, a free-text change, and
# "use your recommendations for the rest"; gate 1 gets a yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv[^?]*(M-001|milestone|as written)", "answer": "Yes, approve it as written"},
  {"batch": 1, "tool": "reply", "answer": "1A, with one change: a URL that is already saved exits with code 3 and prints \"duplicate\". Use your recommendations for the rest."}
]}
JSON
