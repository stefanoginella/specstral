#!/usr/bin/env bash
# The sample project in the "repo" state (evals/_fixture/sample.sh): a first,
# greenfield setup. The scripted user: the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" repo
echo '{"answers": []}' > .git/eval-user.json
