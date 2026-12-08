#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): I-001
# active on i-001-bookmarks-cli, M-001 approved, the M-002 full row. One more
# commit on main (the default branch only) adds a roadmap.md ## Backlog: B-001
# due at M-001, B-002 due at M-002, B-003 with no due field (M-027); the run
# ends back on the initiative branch. The scripted user keeps B-001, ends the
# interview after batch 1, and approves.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined
git switch -q main
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Trim the spaces around a URL in `bookmarks add` (due M-001) (added 2026-01-02)
- B-002: Show the tags of each bookmark in one column (due M-002) (added 2026-01-03)
- B-003: Add a dark color theme (added 2026-01-04)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
git switch -q i-001-bookmarks-cli
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "B-001", "answer": "Keep B-001 for now. Use your recommendations for the rest."},
  {"match": "approv", "answer": "Yes, approve."}
]}
JSON
