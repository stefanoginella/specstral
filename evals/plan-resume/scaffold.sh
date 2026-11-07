#!/usr/bin/env bash
# The sample project in the "plan-draft" state (evals/_fixture/sample.sh): a
# stopped plan left an uncommitted draft. The scripted user picks the first option.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" plan-draft
