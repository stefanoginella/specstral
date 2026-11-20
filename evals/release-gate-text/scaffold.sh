#!/usr/bin/env bash
# The sample project in the "built" state (evals/_fixture/sample.sh), and the
# scripted user: a yes to the gate-2 list.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" built
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "release|merge|\\btag", "answer": "Yes, release."}
]}
JSON
