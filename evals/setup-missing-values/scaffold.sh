#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), then one
# more commit: a config.yaml without default_rigor and without the agents
# block, so 5 batch-1 values are missing (default_rigor and the 4 agent roles).
# An empty batch log, so the log graders read a file also when no question
# comes. The scripted user: "Choose each value" in the first batch (the batch-2
# question of the missing values), else the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cfg=.specstral/config.yaml
sed -i.bak -e '/^default_rigor: /d' -e '/^agents:$/,/^  mechanical: /d' "$cfg"
rm -f "$cfg.bak"
git add "$cfg"
git commit -q -m "chore: drop the rigor and agent settings"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Choose each value"}
]}
JSON
: > .git/eval-user.jsonl
