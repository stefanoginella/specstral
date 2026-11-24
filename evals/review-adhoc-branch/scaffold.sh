#!/usr/bin/env bash
# The sample project in the "adhoc-review" state (evals/_fixture/sample.sh). An untracked notes/todo.md, which the review skips as uncommitted.
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" adhoc-review
mkdir -p notes
printf '# To do\n\n- Ask which tag colors to use.\n' > notes/todo.md
ln -s "../.specstral/.local/reviews/$(date +%F)-branch-feature-tags.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
