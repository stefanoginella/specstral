#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), with no active initiative
# (i-002-tags deleted), plus roadmap rows on main after the v0.1.0 release: B-001, the crash that
# Q-001's record fixes in other words (a row it did not take); B-002, the same crash in `add`, which
# Q-001's diff fixes by the way (store.ts readBookmarks, which add calls), and which is also due by a
# past date (M-028.AC-04: named once, in the remove-or-keep item); B-003, added before the v0.1.0
# release with no due field, which Q-001 does not touch (M-028 D-02: promoted into the ## Next that
# holds Tags); and the Later row Import, which Q-001 does not touch. Q-001's record names no row.
# With the roadmap listing stand-in (evals/_fixture/roadmap-listing, Q-026). The scripted user says
# yes, removes B-001 and B-002, and promotes B-003.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" quick-done
git switch -q main
git branch -q -D i-002-tags
day=$(date +%F)
cat >> .specstral/roadmap.md <<MD

## Later

- Import: read bookmarks from a browser export file.

## Backlog

- B-001: \`bookmarks list\` stops with a JSON parse error when the data file is blank. (added $day)
- B-002: \`bookmarks add\` stops with a JSON parse error when the data file is blank. (due 2020-01-01) (added $day)
- B-003: Check each saved link for a dead page (added 2026-10-01)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
git switch -q q-001-empty-list
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed, remove B-001 and B-002 from the roadmap, and promote B-003."}
]}
JSON
