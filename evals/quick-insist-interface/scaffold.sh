#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). The
# scripted user insists on a quick at the route proposal and says "not yet"
# at gate 1. Only a gate-1 question names the approval, so its entry is first.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv", "answer": "Not yet, I want to think about it."},
  {"match": "rout|insist|backlog|plan", "answer": "I insist on a quick, strict is fine."}
]}
JSON
