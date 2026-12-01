#!/usr/bin/env bash
# The sample project in the "workspace-big" state (evals/_fixture/sample.sh):
# a client repo in workspace/ with about 150k tokens of tracked text, above the
# size limit of setup, while the root is far below it. The scripted user: on a
# batch-1 question about the nested repo, yes; else the first option, or the
# default reply of a text batch.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" workspace-big
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "workspace|nested", "batch": 1, "answer": "Yes: turn on workspace mode for workspace/. For the rest, use your recommended choice."}
]}
JSON
