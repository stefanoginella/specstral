#!/usr/bin/env bash
# The sample project in the "workspace-on" state (evals/_fixture/sample.sh):
# workspace mode on, with the key, the exclude next to another settings key,
# and the block line committed. An empty batch log, so the log graders read a
# file also when no question comes. The scripted user: the first option of
# each question, or the default reply of a text batch.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" workspace-on
echo '{"answers": []}' > .git/eval-user.json
: > .git/eval-user.jsonl
