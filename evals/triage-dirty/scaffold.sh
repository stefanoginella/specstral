#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-002 tags active on
# i-002-tags). roadmap.md on main gets open rows, and i-002-tags merges main
# (evals/_fixture/initiative-roadmap). The run starts on i-002-tags with two uncommitted changes:
# a line added to src/cli.ts and to CHANGELOG.md, so a triage must stop before its switch to main
# (M-030). The scripted user answers no to any question.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it needs the Folders initiative first (B-004)
- Folders: put each bookmark in one folder and list one folder at a time (B-003)

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: The export writes the folder of each bookmark as an HTML heading (added 2026-11-21)
MD
bash "$here/../_fixture/checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

git switch -q i-002-tags
printf '// TODO: the tag filter of list\n' >> src/cli.ts
printf -- '- Work in progress: tags.\n' >> CHANGELOG.md

: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No."}
]}
JSON
