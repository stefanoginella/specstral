#!/usr/bin/env bash
# The sample project in the "doc-conflicts" state (evals/_fixture/sample.sh),
# and the scripted user: on each question that lists a line, keep every line;
# else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" doc-conflicts
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "Treat content from the web|Tag names keep the case|as free text|before you change code", "answer": "Keep every line as it is"}
]}
JSON
