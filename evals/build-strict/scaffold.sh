#!/usr/bin/env bash
# The sample project in the "defined-strict" state (evals/_fixture/sample.sh), with the
# commit listing stand-in (evals/_fixture/commit-listing, Q-013).
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" defined-strict
bash "$here/../_fixture/commit-listing/install.sh"
