#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh): M-001 built with an open blocker, so the Next line is /specstral:uat M-001.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" uat
