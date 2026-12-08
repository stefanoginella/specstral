#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh): I-001
# active on i-001-bookmarks-cli with the M-001 and M-002 full rows. One more
# commit there adds a roadmap.md ## Backlog: three rows due at M-001 (B-001,
# B-002, B-003), one due at M-002 (B-004), one due by a past date (B-005),
# and one with no due field (B-006) (M-027). The scripted user takes B-001,
# rejects B-002, keeps B-003, ends the interview after batch 1, and approves.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" planned
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Trim the spaces around a URL in `bookmarks add` (due M-001) (added 2026-01-02)
- B-002: Open a saved link in the browser from `bookmarks list` (due M-001) (added 2026-01-03)
- B-003: Print a short help text for an unknown command (due M-001) (added 2026-01-04)
- B-004: Show the tags of each bookmark in one column (due M-002) (added 2026-01-05)
- B-005: Check the JSON file size with real data (due 2026-01-15) (added 2026-01-06)
- B-006: Add a dark color theme (added 2026-01-07)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "B-00[1-3]", "answer": "Take B-001 into this milestone, reject B-002, and keep B-003. Use your recommendations for the rest."},
  {"match": "approv", "answer": "Yes, approve."}
]}
JSON
