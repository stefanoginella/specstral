#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh). The user
# asks for a small change that the code already meets.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" uat
