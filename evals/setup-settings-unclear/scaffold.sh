#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh). An empty
# batch log, so the log graders read a file also when no question comes. The
# scripted user: keep every setting as it is, to each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No, keep every setting as it is."}
]}
JSON
: > .git/eval-user.jsonl
