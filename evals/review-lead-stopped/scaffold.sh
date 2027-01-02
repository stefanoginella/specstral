#!/usr/bin/env bash
# M-001 building, whose first review stopped after its reviewers and the merger saved their results
# (evals/_fixture/review-lead/build.sh two): F-01 and F-02 have no row and no fix, and no review lead has a saved
# result.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/review-lead/build.sh" two
