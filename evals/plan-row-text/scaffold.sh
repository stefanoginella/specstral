#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets a ## Next with the
# initiative row Tags, which names six backlog rows (B-001 to B-006), so the first batch lists more
# than 5 lines and goes as text; the Quick: row Tag name fixes (B-007, B-008), which the Tags idea
# matches by meaning; and the Quick: row Sort the list by title (B-009) (M-031). The prompt names
# the Tags row by its title. The scripted user leaves the Tag name fixes row for a quick and ends
# the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Tags: tag each bookmark, list the bookmarks of one tag, and print the tag counts (B-001 to B-006)
- Quick: Tag name fixes (B-007, B-008)
- Quick: Sort the list by title (B-009)

## Backlog

- B-001: `bookmarks add <url> --tag <name>` saves the bookmark with that tag. (added 2026-11-20)
- B-002: `bookmarks add` takes `--tag` more than once, for several tags. (added 2026-11-20)
- B-003: `bookmarks list --tag <name>` lists only the bookmarks with that tag. (added 2026-11-21)
- B-004: `bookmarks tag <url> <name>` adds a tag to a saved bookmark. (added 2026-11-21)
- B-005: `bookmarks untag <url> <name>` removes a tag from a bookmark. (added 2026-11-22)
- B-006: `bookmarks tags` prints each tag with the number of bookmarks that have it. (added 2026-11-22)
- B-007: Tag names are saved in lower case, so `Work` and `work` are one tag. (added 2026-11-23)
- B-008: A tag name with a space is refused with a message that says why. (added 2026-11-23)
- B-009: `bookmarks list --sort title` lists the bookmarks by title. (added 2026-11-24)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Leave the Tag name fixes Quick row for a quick: do not take it or its backlog rows. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:Tag name fixes|Quick|B-007|B-008)", "answer": "Leave the Tag name fixes Quick row for a quick: do not take it or its backlog rows."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
