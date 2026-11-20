#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), and the
# scripted user: the reply to batch 1 answers only question 1; the title
# question gets an answer when it is asked again; gate 1 gets "not yet".
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "1A"},
  {"match": "approv[^?]*(M-001|milestone|as written)", "answer": "Not yet. I want to read it again tomorrow."},
  {"match": "title", "answer": "The title is optional."}
]}
JSON
