#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). The
# idea of the prompt is one concern (a broken data file) with 5 results, so it
# needs 4 to 6 ACs and passes every routing rule. The scripted user: "not yet"
# at gate 1 (a question that names the approval and shows the ACs, so its
# entry is first), and the first option, or the recommended choice of a text
# batch, for each interview question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Not yet, I want to think about it."}
]}
JSON
