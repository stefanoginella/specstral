#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh): I-001
# active on i-001-bookmarks-cli with the M-001 and M-002 full rows. One more
# commit there adds a roadmap.md ## Backlog with no row due at M-001: one due
# at M-002 (B-001), one due by a past date (B-002), and one with no due field
# (B-003) (M-027). The scripted user takes the recommendations and approves.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" planned
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Show the tags of each bookmark in one column (due M-002) (added 2026-01-05)
- B-002: Check the JSON file size with real data (due 2026-01-15) (added 2026-01-06)
- B-003: Add a dark color theme (added 2026-01-07)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv", "answer": "Yes, approve."},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
