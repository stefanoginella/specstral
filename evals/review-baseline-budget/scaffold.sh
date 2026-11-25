#!/usr/bin/env bash
# The sample project in the "baseline" state (evals/_fixture/sample.sh). The scripted user: no to
# the run question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" baseline
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
