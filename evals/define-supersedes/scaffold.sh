#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), on the
# I-002 branch: M-001 is done, and M-003 changes what its list prints.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git switch -q i-002-tags
