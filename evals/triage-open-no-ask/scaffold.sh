#!/usr/bin/env bash
# The state and the typed idea of triage-ask (evals/_fixture/triage-input, state "main"): the format
# that the reading club shares links in is in no project file and on no web page. The run has no ask
# tool, as in `claude -p`, so the point stays open and nothing may be written (Q-046).
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/install.sh"
