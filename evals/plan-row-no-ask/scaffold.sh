#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next with the
# initiative row Search (B-001, B-002) and the row Tags, and B-003, a backlog row that matches the
# Search idea only by meaning (M-031). The prompt names the Search row by its title. The run has
# no ask tool, as in `claude -p`.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Search: find bookmarks by a word in the title or the URL (B-001, B-002)
- Tags: tag each bookmark and list the bookmarks of one tag.

## Backlog

- B-001: `bookmarks find <word>` lists the bookmarks whose title holds the word. (added 2026-11-20)
- B-002: `bookmarks find` also matches the URL. (added 2026-11-20)
- B-003: When I remember only one word of a page, I cannot get its link back without reading the whole list. (added 2026-11-21)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
