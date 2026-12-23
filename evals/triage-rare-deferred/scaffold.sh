#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so the run starts on main with no active initiative. roadmap.md has no ## Next, and
# 4 backlog rows that were checked today (evals/_fixture/checked-rows), so no agent starts (M-044):
#   B-001 a Rare: row on src/store.ts, the file that B-003 changes too; B-002 a Rare: row on
#   src/cli.ts, which no other row changes; B-003 a bug in src/store.ts; B-004 a missing field in
#   package.json
# and a ## Deferred section with one row that has an ID and a date, and one with neither. The triage
# listing stand-in writes .git/eval-triage.txt after each git write. The scripted user says yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: Rare: two `bookmarks add` runs at the same moment write the same temp file in `src/store.ts` → the link of one run is lost. (added 2026-06-01)
- B-002: Rare: a saved title holds a terminal control code → `bookmarks list` in `src/cli.ts` sends it to the terminal, which runs it. (added 2026-06-02)
- B-003: A damaged data file stops every command with a stack trace; `readBookmarks` in `src/store.ts` should name the file and say how to repair it. (added 2026-06-03)
- B-004: `package.json` has no `bin` field, so `npm link` gives no `bookmarks` command. (added 2026-06-04)
MD
bash "$here/../_fixture/checked-rows/stamp.sh"
cat >> .specstral/roadmap.md <<'MD'

## Deferred

- B-005: `bookmarks list --count` prints only the number of saved links. (added 2026-06-05)
- `bookmarks list` prints the day on which each link was saved.
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"

bash "$here/../_fixture/triage-input/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
