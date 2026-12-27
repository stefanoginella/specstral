#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative is in flight. On main, roadmap.md gets seven rows that the
# first batch must name (Q-045): four Quick: rows (B-001 to B-004) and two backlog rows (B-005,
# B-006) that the idea of a readable list matches by meaning, and B-007, which is due by a past date
# and does not match. The Quick: row Save several links at once (B-008) and B-009 neither match nor
# are due. The scripted user takes the Cut long titles row and B-005 and leaves the others. The same
# answer goes to every question on the rows, single or joined, in any batch, because the script
# cannot know which rows one question covers. It speaks only of the rows shown there, so a row that
# the first batch leaves out stays open, and a later batch asks about it.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Number the lines (B-001)
- Quick: Cut long titles (B-002)
- Quick: Align the columns (B-003)
- Quick: Save several links at once (B-008)
- Quick: Mark missing titles (B-004)

## Backlog

- B-001: `bookmarks list` prints a number in front of each bookmark. (added 2026-11-20)
- B-002: `bookmarks list` cuts a title that is longer than 60 characters and ends it with `...`. (added 2026-11-20)
- B-003: `bookmarks list` pads the URLs, so all titles start in the same column. (added 2026-11-21)
- B-004: `bookmarks list` prints `(no title)` for a bookmark that has no title. (added 2026-11-21)
- B-005: `bookmarks list` ends with a line that says how many bookmarks there are. (added 2026-11-22)
- B-006: `bookmarks list` prints the URLs in a dim color, so the titles stand out. (added 2026-11-22)
- B-007: Import the bookmarks of a browser from its HTML export file. (due 2026-01-15) (added 2026-01-03)
- B-008: `bookmarks add` takes several URLs in one call. (added 2026-11-23)
- B-009: `bookmarks --version` prints the version. (added 2026-11-23)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "No explore: plan now. Of the roadmap rows shown here, take only the Quick row Cut long titles (with its B-002) and B-005. Leave every other row shown here on the roadmap as it is; this initiative does not build those. For the questions here that are not about roadmap rows, use your recommendations."},
  {"match": "B-00[1-7]|Number the lines|Cut long titles|Align the columns|Mark missing titles|roadmap|backlog", "answer": "Of the roadmap rows shown here, take only the Quick row Cut long titles (with its B-002) and B-005. Leave every other row shown here on the roadmap as it is; this initiative does not build those. For the questions here that are not about roadmap rows, use your recommendations."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
