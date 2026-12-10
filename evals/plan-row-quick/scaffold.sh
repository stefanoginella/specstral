#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next with the
# Quick: row Sort the list by title (B-001), which the idea does not match; the Quick: row Clearer
# add errors (B-002, B-003), which the idea of friendly errors matches by meaning; and the
# initiative row Search (M-031). The scripted user takes the Clearer add errors row into the plan
# and ends the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-001)
- Quick: Clearer add errors (B-002, B-003)
- Search: find bookmarks by a word in the title or the URL.

## Backlog

- B-001: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add` with a URL that has no scheme says "invalid URL" but not that it needs http or https. (added 2026-11-21)
- B-004: `bookmarks list --limit <n>` lists only the newest n bookmarks. (added 2026-11-21)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Take the Clearer add errors Quick row and its backlog rows into this initiative. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:Clearer add errors|Quick|B-002|B-003|roadmap|backlog)", "answer": "Take it: the Clearer add errors Quick row and its backlog rows join this initiative."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
