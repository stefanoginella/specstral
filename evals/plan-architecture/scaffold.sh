#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), and the
# scripted user: skip an explore; else the first option, with no "use your
# recommendations", so the session asks each architecture topic.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "explore", "answer": "Skip the explore and plan now"}
]}
JSON
