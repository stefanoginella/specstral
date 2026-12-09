#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). On
# main, roadmap.md gets a ## Next with an initiative row and no Quick: row,
# and a ## Backlog row. The prompt has no input, so the quick asks for the
# idea (M-029); the scripted user then has none, so no unit or branch follows.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Tags: group bookmarks by topic and list one topic at a time.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Never mind, I have no change in mind yet. Stop here."}
]}
JSON
