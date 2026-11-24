#!/usr/bin/env bash
# The sample project in the "adhoc-workspace" state (evals/_fixture/sample.sh).
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" adhoc-workspace
ln -s "../.specstral/.local/reviews/$(date +%F)-branch-feature-average.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
