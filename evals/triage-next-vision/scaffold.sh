#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh), with the sample
# project's .specstral/vision.md (one developer on one machine, who works in the terminal; save a
# link and find it again in seconds, without leaving the terminal). The scaffold puts a ## Next
# initiative row first that widens the vision: Snippets (B-005), save code snippets too, not only
# links (a new problem and outcome, the users still true). The prompt gives no input. The scripted
# user says no, so nothing is written or committed (Q-035). The triage listing stand-in writes
# .git/eval-triage.txt after each git write.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
test -f .specstral/vision.md
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Snippets: save code snippets from the terminal too, not only links, and find them again the same way (B-005)
- Folders: put each bookmark in one folder and list one folder at a time (B-003)
- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it comes after Folders (B-004)

## Later

- Import: read bookmarks from an HTML export file, once Export has shipped.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: The export writes the folder of each bookmark as an HTML heading (added 2026-11-21)
- B-005: `bookmarks snippet add` saves a code snippet with a title, and `bookmarks find` finds it as it finds links (added 2026-11-22)
MD
bash "$fixture/../checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add a next row"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No. Write nothing and commit nothing."}
]}
JSON
