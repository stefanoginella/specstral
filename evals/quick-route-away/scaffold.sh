#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the roadmap listing stand-in (evals/_fixture/roadmap-listing), which shows
# the row on the initiative branch to the graders.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture" && pwd)"
bash "$fixture/sample.sh" released
bash "$fixture/roadmap-listing/install.sh"
