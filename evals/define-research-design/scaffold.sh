#!/usr/bin/env bash
# The same project as define-research-correct: "planned" with the committed
# R-001, which holds the decided design of the URL schemes of add.
set -euo pipefail
exec bash "$(dirname "$0")/../define-research-correct/scaffold.sh"
