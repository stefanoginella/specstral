#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh). The run
# has no ask tool, as in `claude -p`.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" setup
