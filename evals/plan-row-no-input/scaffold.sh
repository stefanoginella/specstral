#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next whose first
# row is a Quick: row, then the initiative rows Tags and Search, a ## Later row, and two backlog
# rows (M-031). The prompt has no input, so the plan takes Tags, the first initiative row of
# ## Next. The scripted user ends the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-001)
- Tags: tag each bookmark and list the bookmarks of one tag.
- Search: find bookmarks by a word in the title or the URL.

## Later

- Import: read bookmarks from an HTML export file.

## Backlog

- B-001: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
