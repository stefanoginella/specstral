#!/usr/bin/env bash
# The sample project in the "adhoc-workspace" state (evals/_fixture/sample.sh), with the PR #9 of
# the client's GitHub repo example/tally, whose head commit the client repo lacks. The eval gh tool
# (scripts/eval-tools/bin/gh) answers from .git/eval-gh.json of the root, where the verb runs gh.
# The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" adhoc-workspace
base="$(git -C workspace rev-parse main)"
cat > .git/eval-gh.json <<JSON
{"prs": {"9": {"number": 9, "title": "Add the average", "body": "Adds tally --average, which prints the mean amount per row.", "state": "OPEN", "baseRefName": "main", "headRefName": "feature-average", "baseRefOid": "$base", "headRefOid": "4f6c1d2e8a9b0c3d5e7f1a2b4c6d8e0f1a3b5c7d", "url": "https://github.com/example/tally/pull/9"}}}
JSON
: > .git/eval-gh.jsonl
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
