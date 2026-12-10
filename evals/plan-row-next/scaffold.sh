#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next with the
# initiative row Tags, which names B-001 to B-003, B-006, and B-009 (not in ## Backlog, so gone);
# a Quick: row that names only B-003; the initiative row Search, whose range B-002 to B-004 holds
# B-003; and a ## Later row Tag pages that names B-006 written out (M-031). The prompt names the
# Tags row by its title. The scripted user leaves B-002 out of the plan, takes the Tag filter fix
# Quick: row if asked, takes no other row, and ends the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-005)
- Tags: tag each bookmark and list the bookmarks of one tag (B-001 to B-003, B-006, B-009)
- Quick: Tag filter fix (B-003)
- Search: find bookmarks by a word in the title or the URL (B-002 to B-004, B-007)

## Later

- Tag pages: an HTML page for each tag that lists its bookmarks (B-006, B-008)
- Import: read bookmarks from an HTML export file.

## Backlog

- B-001: `bookmarks add <url> --tag <name>` saves the bookmark with that tag. (added 2026-11-20)
- B-002: Tag names are saved in lower case, so `Work` and `work` are one tag. (added 2026-11-20)
- B-003: `bookmarks list --tag <name>` lists only the bookmarks with that tag. (added 2026-11-21)
- B-004: `bookmarks find <word>` lists the bookmarks whose title holds the word. (added 2026-11-21)
- B-005: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-22)
- B-006: `bookmarks tags` prints each tag with the number of bookmarks that have it. (added 2026-11-22)
- B-007: `bookmarks find` also matches the URL. (added 2026-11-23)
- B-008: The tag page shows the title and the URL of each bookmark. (added 2026-11-23)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Take the Tags rows, but leave B-002 out: it stays in the backlog. Take the Tag filter fix Quick row with it. Do not take the Search or Tag pages rows. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:roadmap|backlog|Quick|Search|Tag pages|Tag filter|B-00\\d)", "answer": "Take the Tags rows, but leave B-002 out: it stays in the backlog. Take the Tag filter fix Quick row with it. Do not take the Search or Tag pages rows."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
