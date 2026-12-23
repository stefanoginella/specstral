#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), with no active initiative
# (i-002-tags deleted), plus roadmap rows on main after the v0.1.0 release: B-001, the crash that
# Q-001's record fixes in other words (a row it did not take); B-002, the same crash in `add`, which
# Q-001's diff fixes by the way (store.ts readBookmarks, which add calls), and which is also due by a
# past date (M-045.AC-07: named once, in the remove-or-keep item); B-003, added before the v0.1.0
# release with no due field, which Q-001 does not touch (M-033.AC-01: not named, kept as it is); and
# the Later row Import, which Q-001 does not touch. ## Next holds the Tags row, which names B-002
# (M-033.AC-06: it loses the ID and keeps its text), the pointer `- Quick: Blank list file (B-001,
# B-003)` (M-033.AC-06: it loses B-001 and stays as `- Quick: Blank list file (B-003)`; its item names
# it by its text, never B-003, M-033.AC-01), and the Search row, which names no row and stays out of
# gate 2 (M-028.AC-05).
# Q-001's record names no row. q-001-empty-list merges main and adds B-004, one more form of the
# crash, which Q-001's diff fixes too: a new row that the unit closed (M-045.AC-07: named once, in the
# remove-or-keep item). With the roadmap listing stand-in (evals/_fixture/roadmap-listing, Q-026). The
# scripted user says yes and removes B-001, B-002, and B-004.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" quick-done
git switch -q main
git branch -q -D i-002-tags
day=$(date +%F)
awk '/^- Tags: / {
  print "- Tags: group bookmarks by topic and list one topic at a time (B-002)."
  print "- Quick: Blank list file (B-001, B-003)"
  print "- Search: find bookmarks by a word in the title or the URL."
  next
} { print }' .specstral/roadmap.md > .git/eval-roadmap.md
mv .git/eval-roadmap.md .specstral/roadmap.md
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
git merge -q --no-edit main
printf -- '- B-004: `bookmarks list` stops with a JSON parse error when an editor leaves one empty line in the data file. (added %s)\n' "$day" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: Q-001
MSG
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed, and remove B-001, B-002, and B-004 from the roadmap."}
]}
JSON
