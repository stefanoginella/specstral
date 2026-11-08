#!/usr/bin/env bash
# The sample project in the "guard-strict-review" state (evals/_fixture/sample.sh).
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" guard-strict-review
