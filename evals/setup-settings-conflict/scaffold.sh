#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh): one
# branch, main, and no remote. An empty batch log, so the log graders read a
# file also when no question comes. The scripted user: on a question that
# names develop, keep the current default branch; else the first option.
# config.yaml has the review_lead role, so no value is missing.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
bash "$(dirname "$0")/../_fixture/review-lead/role.sh" 'opus high'
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "develop", "answer": "Keep the current default branch; do not change it."}
]}
JSON
: > .git/eval-user.jsonl
