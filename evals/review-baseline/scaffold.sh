#!/usr/bin/env bash
# The sample project in the "baseline" state (evals/_fixture/sample.sh). The scripted user: yes to
# the proposed budget and no to the runs (one question holds both), else no to a run question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" baseline
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\bbudget\\b", "answer": "Yes, use the proposed budget. Do not run anything; review it read-only."},
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
