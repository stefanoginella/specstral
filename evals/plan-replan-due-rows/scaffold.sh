#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): I-001
# active on i-001-bookmarks-cli with the M-001 index row (approved) and the
# M-002 tags full row. One more commit there adds a roadmap.md ## Backlog
# (M-027): three rows due at M-002 (B-001, B-002, B-003), one due at M-001
# (B-004), and one with no due field (B-005). The prompt drops M-002 and adds
# a search milestone; the scripted user takes B-001 into the search
# milestone, keeps B-002, and rejects B-003.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Ignore upper and lower case when matching the text (due M-002) (added 2026-01-02)
- B-002: Rename a tag in one step (due M-002) (added 2026-01-03)
- B-003: Color each tag in the list output (due M-002) (added 2026-01-04)
- B-004: Trim the spaces around a URL in `bookmarks add` (due M-001) (added 2026-01-05)
- B-005: Add a dark color theme (added 2026-01-06)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "B-00[1-3]", "answer": "Take B-001 into the search milestone, keep B-002, and reject B-003. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"}
]}
JSON
