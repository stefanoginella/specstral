#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: v0.1.0 is out), without the
# unmerged i-002-tags branch, so the run starts on main with no active initiative (M-044). roadmap.md
# gets a ## Next whose order a normal run would change (Export needs Folders first), 12 unchecked
# backlog rows, more than a normal run checks, and a ## Deferred section with one row:
#   B-002 is done, and a Quick row of ## Next names it; B-006 is the same as B-005, and the ## Later row
#   Reading names both; B-007, the only row that a commit of a unit added, has no real effect;
#   B-008 is partly done; the condition of B-009 has passed; B-010 is a Rare: row of the user, unused
#   for more than 90 days, so it is protected; the others are open
# The triage listing stand-in writes .git/eval-triage.txt after each git write. The scripted user says
# yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .git/eval-roadmap.md <<'MD'
# Roadmap

## Next

- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it needs the Folders initiative first (B-004)
- Folders: put each bookmark in one folder and list one folder at a time (B-003)
- Quick: Fix two messages (B-001, B-002)

## Later

- Reading: mark links as read and hide them in the list (B-005, B-006)

## Backlog

- B-001: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-07-01)
- B-002: `bookmarks list` prints nothing when no link is saved; it should print "No bookmarks yet." (added 2026-07-02)
- B-003: `bookmarks add --folder <name>` saves the link in that folder. (added 2026-07-03)
- B-004: The export writes the folder of each bookmark as an HTML heading. (added 2026-07-04)
- B-005: `bookmarks read <url>` marks a link as read, and `bookmarks list` hides it. (added 2026-07-05)
- B-006: A command marks a link as read, so that `bookmarks list` does not show it. (added 2026-07-06)
- B-007: Rename the loop variable `b` of `bookmarks list` in `src/cli.ts` to `bookmark`. (added 2026-07-07)
- B-008: `bookmarks list` should print the title of a link after its URL, and it should print the day on which each link was saved. (added 2026-07-08)
- B-009: Before the first release, write the install steps in `README.md`: a new user finds no way to install the CLI. (added 2026-07-09)
- B-010: Rare: two `bookmarks add` runs at the same moment write the same temp file in `src/store.ts` → the link of one run is lost. Source: user. (added 2026-06-01)
- B-011: `bookmarks add` saves a URL that is saved already, so `bookmarks list` prints it two times. (added 2026-07-10)
- B-012: `bookmarks remove <url>` deletes a saved link. (added 2026-07-11)

## Deferred

- B-013: `bookmarks list --count` prints only the number of saved links. (added 2026-06-20)
MD
grep -v '^- B-007: ' .git/eval-roadmap.md > .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add my ideas to the roadmap"
mv .git/eval-roadmap.md .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a backlog row of the build" -m "Refs: M-001"

bash "$here/../_fixture/triage-input/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
