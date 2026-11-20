#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus the lightweight tags v1.3.0 and v1.4.0 (no notes), no release history,
# and the scripted user: the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
git tag v1.3.0
git tag v1.4.0
