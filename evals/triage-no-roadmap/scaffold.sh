#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so the run starts on main with no active initiative branch. main has no
# .specstral/roadmap.md (M-030). The scripted user says yes to any question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
git rm -q .specstral/roadmap.md
git commit -q -m "docs: remove the roadmap"

: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes."}
]}
JSON
