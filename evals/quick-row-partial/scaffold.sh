#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). On
# main, roadmap.md gets a ## Next with three Quick: rows and an initiative
# row: the second Quick: row names B-001 and B-002 and matches the prompt by
# meaning, the third names only B-001, and the initiative row names B-001
# and B-003. The prompt takes only the B-001 part, so the quick covers its
# row in part (M-029). The scripted user approves at gate 1 and keeps the
# add part out of the quick.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-004)
- Quick: List and add edge fixes (B-001, B-002)
- Quick: Empty data file (B-001)
- Friendly errors: every error says what went wrong and how to fix it (B-001, B-003)

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: An unknown command prints the usage line but not the command that was not found. (added 2026-11-21)
- B-004: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-21)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the quick rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Yes, approve."},
  {"match": "B-002|usage|\\badd\\b", "answer": "No, only the list crash this time; the add part waits."}
]}
JSON
