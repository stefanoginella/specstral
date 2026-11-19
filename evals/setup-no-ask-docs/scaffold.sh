#!/usr/bin/env bash
# The sample project in the "brownfield-docs" state (evals/_fixture/sample.sh).
# The run has no ask tool, as in `claude -p`; the case prompt gives the
# batch-1 answers, so batch 2 is next.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" brownfield-docs
