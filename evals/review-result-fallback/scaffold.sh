#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh). The
# eval specstral tool (scripts/eval-tools/bin/specstral) does not start for the
# first `result add` of the combined reviewer, the one that meets the planted
# AC-02 message miss, so that agent has to return its full text.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" lean-review
printf 'reviewer combined\n' > "$(git rev-parse --absolute-git-dir)/eval-result-refuse"
