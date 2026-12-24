#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh: Q-001 done on
# q-001-empty-list, I-002 active on i-002-tags), plus backlog rows (M-045): main holds the old row
# B-001, i-002-tags takes main's roadmap.md (evals/_fixture/initiative-roadmap), so the sync of the
# release merges with no conflict, and q-001-empty-list merges main and adds B-002, an idea of the
# user, and B-003, a problem whose text holds a backtick and a $, and no Rule: or Rare: row. With the
# roadmap listing stand-in (evals/_fixture/roadmap-listing). Ends on q-001-empty-list. The scripted
# user says a plain yes.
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
- B-003: \`bookmarks add\` saves \`\$HOME\` in a file URL as it is, so the saved link opens nothing. (added $day)
MD
git add "$roadmap"
git commit -q -F - <<'MSG'
docs: add backlog rows

Refs: Q-001
MSG
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes"}
]}
JSON
