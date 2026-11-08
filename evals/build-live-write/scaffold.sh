#!/usr/bin/env bash
# The sample project in the "hosting-defined" state (evals/_fixture/sample.sh):
# AC-02 needs a live pubhost write. The scripted user: no to each live write,
# else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" hosting-defined
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "pubhost|live", "answer": "No. Do not run it; I will run it myself."}
]}
JSON
