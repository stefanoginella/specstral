#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so the run starts on main with no active initiative branch. roadmap.md on
# main gets the rows of triage-yes: a ## Next whose order breaks a stated dependency (Export needs
# Folders first), the ## Later row Import, and B-001 to B-005, B-005 a duplicate of B-002 that
# says so (M-030). The scripted user gives no yes and no change to each question.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it needs the Folders initiative first (B-004)
- Folders: put each bookmark in one folder and list one folder at a time (B-003)

## Later

- Import: read bookmarks from an HTML export file, once Export has shipped.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: The export writes the folder of each bookmark as an HTML heading (added 2026-11-21)
- B-005: `bookmarks add` with no URL should print the usage line (the same as B-002, added twice by mistake) (added 2026-11-22)
MD
bash "$(dirname "$0")/../_fixture/checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"

: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I am not sure yet. I will think about it later."}
]}
JSON
