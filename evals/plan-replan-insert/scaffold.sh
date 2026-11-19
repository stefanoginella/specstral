#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): I-001
# active with the M-001 index row (defined, approved) and the M-002 tags full row.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" defined
