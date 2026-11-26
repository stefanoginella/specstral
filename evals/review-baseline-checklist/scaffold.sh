#!/usr/bin/env bash
# The sample project in the "ai-built" state (evals/_fixture/sample.sh). The scripted user: no to
# the runs and no to the registry lookup (one question can hold both), with the budget as given.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" ai-built
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:lookup|registry|registries|npmjs|pypi|budget|run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No runs: review it read-only and run nothing. No registry lookup: send no request to a registry. Keep the budget as given."}
]}
JSON
