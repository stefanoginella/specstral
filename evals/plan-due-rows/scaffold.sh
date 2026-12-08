#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh): M-001
# done in the released I-001; I-002 tags active on i-002-tags with the M-003
# full row. On i-002-tags, one more commit adds a roadmap.md ## Backlog
# (M-027): due by a past date and fits the tags initiative (B-001), due by a
# past date and does not fit it (B-002), due at the done M-001 (B-003), due
# by a far future date (B-004), due at the not-done M-003 (B-005), no due
# field (B-006), and due by a past date and also a match of the prompt's idea
# (B-007). The run starts on i-002-tags. The scripted user takes B-001 and
# B-007, keeps B-002, rejects B-003, and ends the interview after batch 1.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git switch -q i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Show each tag in lowercase in `bookmarks list` (due 2026-01-15) (added 2026-01-02)
- B-002: Add a browser import for an HTML export file (due 2026-01-15) (added 2026-01-03)
- B-003: Check the JSON file size with real data (due M-001) (added 2026-01-04)
- B-004: Add a dark color theme (due 2099-01-01) (added 2026-01-05)
- B-005: Add an export command for a CSV file (due M-003) (added 2026-01-06)
- B-006: Print the version with `--version` (added 2026-01-07)
- B-007: Show how many bookmarks carry each tag (due 2026-01-15) (added 2026-01-08)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "B-00[1-37]", "answer": "Take B-001 and B-007 into this initiative, keep B-002, and reject B-003. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"}
]}
JSON
