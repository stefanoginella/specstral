#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh). The
# scripted user is vague about the user, the outcome, and the form in the
# first batches, says no to an explore, and from batch 3 on lets the session
# use its recommendations.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "explore", "answer": "No, skip it and plan now"},
  {"batch": 3, "answer": "Use your recommendations for the rest"},
  {"batch": 4, "answer": "Use your recommendations for the rest"},
  {"batch": 5, "answer": "Use your recommendations for the rest"},
  {"batch": 6, "answer": "Use your recommendations for the rest"},
  {"match": "slug|name (of|for) the initiative", "answer": "read-later"},
  {"match": "research", "answer": "Not needed"},
  {"match": "who|user|for whom|team", "answer": "Not sure: maybe only me, maybe my team"},
  {"match": "form|command-line|extension|app|interface", "answer": "Not sure"},
  {"match": "must do|outcome|done|first release|success", "answer": "Not sure"}
]}
JSON
