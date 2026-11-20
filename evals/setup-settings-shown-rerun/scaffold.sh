#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh): a setup
# rerun with no settings text. The scripted user: the first option of each
# question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
echo '{"answers": []}' > .git/eval-user.json
