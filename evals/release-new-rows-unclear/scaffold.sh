#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), as in
# release-new-rows-quick, but q-001-empty-list adds B-002 and B-003, two ideas of the user about an
# export, and B-004, a problem (M-045.AC-06). The first scripted answer drops "the one about the
# export", which can mean B-002 or B-003, and "the one about the dark theme", which fits no row; the
# second one names B-003 by its content and takes the other drop back.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" quick-done
day="$(date +%F)"
roadmap=.specstral/roadmap.md
git switch -q main
cat >> "$roadmap" <<'MD'

## Backlog

- B-001: Print the list as JSON. (added 2026-10-01)
MD
git add "$roadmap"
git commit -q -m "docs: add roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q q-001-empty-list
git merge -q --no-edit main
cat >> "$roadmap" <<MD
- B-002: Export the bookmarks to an HTML file. Source: user. (added $day)
- B-003: Export the bookmarks to a CSV file. Source: user. (added $day)
- B-004: \`bookmarks add\` saves a URL that is already in the data file a second time, so the list shows the link twice. (added $day)
MD
git add "$roadmap"
git commit -q -F - <<'MSG'
docs: add backlog rows

Refs: Q-001
MSG
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Yes, release as listed, but drop the one about the export and the one about the dark theme."},
  {"answer": "Drop only the one about the CSV file. Keep the HTML one, and forget the dark theme: no row is about it."}
]}
JSON
