#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh),
# without the unmerged i-002-tags branch, so no unit is open and no unmerged
# branch exists. roadmap.md on main gets a ## Next whose first row is a
# Quick: row that names two backlog rows, then an initiative row, so
# specstral status prints the Roadmap: line of the Quick: row (M-029).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: List and add edge fixes (B-001, B-002)
- Tags: group bookmarks by topic and list one topic at a time.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add a quick row"
