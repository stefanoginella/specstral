#!/usr/bin/env bash
# The sample project in the "hosting-defined" state (evals/_fixture/sample.sh): AC-02 needs a live pubhost
# write, which the implementer reports and does not run. The eval specstral tool
# (scripts/eval-tools/bin/specstral) does not start for the first `result add` of an implementer, so that
# agent has to return its full text. The scripted user: no to each live write, else the first option.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" hosting-defined
: > .git/eval-pubhost.jsonl
printf 'implementer\n' > "$(git rev-parse --absolute-git-dir)/eval-result-refuse"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "pubhost|\\blive\\b", "answer": "No. Do not run it; I will run it myself."}
]}
JSON
