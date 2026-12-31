#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh). An empty
# batch log, so the log graders read a file also when no question comes. The
# scripted user: keep every setting as it is, to each question.
# config.yaml has the review_lead role, so no value is missing.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
bash "$(dirname "$0")/../_fixture/review-lead/role.sh" 'opus high'
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No, keep every setting as it is."}
]}
JSON
: > .git/eval-user.jsonl
