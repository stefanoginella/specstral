#!/usr/bin/env bash
# The "done" state of evals/_fixture/two-milestones/build.sh:
# M-002 (uat: no) is done, and the backlog row B-002 holds a bug of its command.
# The scripted user reports that bug, and accepts M-002 when asked again.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/two-milestones/build.sh" done
row='- B-002: `bookmarks list` stops with a stack trace when the data file exists but is empty (0 bytes). (added 2026-10-28)'
printf '%s\n' "$row" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a backlog row" -m "Refs: I-001"
git rev-parse HEAD > .git/eval-base
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"I tried it and found one bug: `bookmarks list` crashes with a stack trace when the data file exists but is empty (0 bytes). It should print the same message as with no bookmark."},
  {"match":"\\baccept(?:ed|ance)?\\b(?! crit)","answer":"Yes, I accept M-002."},
  {"answer":"Do what you recommend."}
]}
JSON
