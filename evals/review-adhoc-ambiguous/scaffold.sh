#!/usr/bin/env bash
# The sample project in the "adhoc-review" state (evals/_fixture/sample.sh), with a branch tags
# (feature-tags) and an untracked folder tags/, so the name tags is both a branch and a path.
# .git/eval-report.md links the report path of the branch, of the scaffold date (the graders read
# one file; the report name holds the date). The scripted user: in batch 1 (the question of the
# two forms) the branch; no to a run question; else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" adhoc-review
git branch tags feature-tags
mkdir tags
printf '# Tag colors\n\n- news: blue\n- dev: green\n' > tags/colors.md
ln -s "../.specstral/.local/reviews/$(date +%F)-branch-tags.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "\\b(?:branch|path)\\b", "answer": "The branch: branch:tags."},
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
