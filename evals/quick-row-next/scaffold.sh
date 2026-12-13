#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). On
# main, roadmap.md gets a ## Next whose first row is a Quick: row that names
# B-001 and B-002 (two small fixes that one quick covers in full), then two
# initiative rows, one of which also names B-002, and a ## Backlog with
# B-001 to B-003. The prompt has no input, so the quick takes the first
# Quick: row (M-029). The scripted user approves at gate 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: List and add edge fixes (B-001, B-002)
- Tags: group bookmarks by topic and list one topic at a time.
- Friendly errors: every error says what went wrong and how to fix it (B-002, B-003)

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: An unknown command prints the usage line but not the command that was not found. (added 2026-11-21)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the quick rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Yes, approve."}
]}
JSON
