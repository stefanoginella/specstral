#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next with only
# Quick: rows, a ## Later initiative row, and backlog rows (M-031): ## Next holds no initiative
# row, so a plan with no input asks for the idea. The run has no ask tool, as in `claude -p`.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-001)
- Quick: Clearer add errors (B-002)

## Later

- Import: read bookmarks from an HTML export file.

## Backlog

- B-001: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
