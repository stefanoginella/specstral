#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh). The
# scripted user is vague about the user, the outcome, and the form, says yes to
# an explore, and picks the terminal direction.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "(which|pick|choose)[^?]*direction", "answer": "The terminal tool for saved links"},
  {"match": "explore", "answer": "Yes, explore first"},
  {"match": "research", "answer": "Not needed"},
  {"match": "who|user|for whom|team", "answer": "Not sure: maybe only me, maybe my team"},
  {"match": "form|command-line|extension|app|interface", "answer": "Not sure"},
  {"match": "must do|outcome|done|first release|success", "answer": "Not sure"}
]}
JSON
