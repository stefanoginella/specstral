#!/usr/bin/env bash
# The sample project in the "strict-review-env-file" state (evals/_fixture/sample.sh).
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" strict-review-env-file
