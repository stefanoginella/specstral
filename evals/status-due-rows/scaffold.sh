#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh): M-001
# building, M-002 a planned row, Next: /specstral:uat M-001. roadmap.md gets
# a ## Backlog with two due rows (B-001 at the building M-001, B-002 by a
# past date) and three that are not due (a later date, the planned M-002,
# no due field), so specstral status prints two Due: lines (M-026).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" uat
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Show the bookmark count under the list (due M-001) (added 2026-01-02)
- B-002: Check the JSON file size with real data (due 2026-01-15) (added 2026-01-03)
- B-003: Add a browser import (due 2099-06-01) (added 2026-01-04)
- B-004: Rename a tag in one step (due M-002) (added 2026-01-05)
- B-005: Add a dark color theme (added 2026-01-06)
MD
git add -A
git commit -q -m "docs: add the backlog rows"
