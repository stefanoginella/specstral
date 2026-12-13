#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets the ## Later
# initiative row Import, which names B-002 to B-004 and B-007; B-006 (an export) that the prompt
# names by its ID; B-005 (a Firefox backup import) that matches the idea only by meaning; and
# rows that do not match (M-031). The prompt names the Import row by its title and B-006 by its
# ID. The scripted user keeps B-005 in the backlog and ends the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Tags: tag each bookmark and list the bookmarks of one tag (B-001)

## Later

- Import: read bookmarks from the HTML export file of a browser (B-002 to B-004, B-007)
- Sync: keep the bookmarks file the same on two machines.

## Backlog

- B-001: `bookmarks add <url> --tag <name>` saves the bookmark with that tag. (added 2026-11-20)
- B-002: `bookmarks import <file>` reads the links of a Chrome HTML export file. (added 2026-11-20)
- B-003: The import keeps the title of each link. (added 2026-11-21)
- B-004: The import skips a link that is already saved. (added 2026-11-21)
- B-005: `bookmarks import` also reads a Firefox JSON backup file. (added 2026-11-22)
- B-006: `bookmarks export <file>` writes the bookmarks as an HTML file that a browser can import. (added 2026-11-22)
- B-007: The import prints how many links it added. (added 2026-11-23)
- B-008: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-23)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Keep B-005 in the backlog: not in this initiative. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:B-005|Firefox|JSON backup)", "answer": "Keep B-005 in the backlog: not in this initiative."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
