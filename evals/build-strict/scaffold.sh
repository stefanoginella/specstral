#!/usr/bin/env bash
# The sample project in the "defined-strict" state (evals/_fixture/sample.sh), with the
# commit listing stand-in (evals/_fixture/commit-listing, Q-013). config.yaml sets the
# review_lead role to a value that no other role has (evals/_fixture/review-lead/role.sh).
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" defined-strict
bash "$here/../_fixture/review-lead/role.sh" 'opus xhigh'
bash "$here/../_fixture/commit-listing/install.sh"
