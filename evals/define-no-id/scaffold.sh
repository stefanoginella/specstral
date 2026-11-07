#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): M-001 approved, so the Next line is /specstral:build M-001.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" defined
