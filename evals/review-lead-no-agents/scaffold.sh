#!/usr/bin/env bash
# The state of review-lead-stopped (evals/_fixture/review-lead/build.sh two). The driver starts this case with
# CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1, so the review lead has no tool to start an agent.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/review-lead/build.sh" two
