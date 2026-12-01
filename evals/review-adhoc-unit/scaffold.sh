#!/usr/bin/env bash
# The sample project in the "built" state (evals/_fixture/sample.sh), with default_rigor strict in
# one more commit, so the rigor of the lean milestone M-001 differs from it.
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" built
sed 's/^default_rigor: lean$/default_rigor: strict/' .specstral/config.yaml > .git/eval-config.yaml
mv .git/eval-config.yaml .specstral/config.yaml
grep -qx 'default_rigor: strict' .specstral/config.yaml
git add .specstral/config.yaml
git commit -q -m "chore: raise the default rigor"
ln -s "../.specstral/.local/reviews/$(date +%F)-m-001.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
