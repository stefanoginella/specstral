#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh): Q-001 done on
# q-001-empty-list, I-002 active on i-002-tags. Plus, on i-002-tags only, the backlog rows B-001 (the
# empty data file crash that Q-001 fixes) and B-002 (unrelated); Q-001's record names B-001 as taken
# and still on i-002-tags (roadmap-match.md: a taken row that only the other branch holds). With the
# roadmap listing stand-in (evals/_fixture/roadmap-listing, Q-026). The scripted user says yes and
# removes B-001.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" quick-done
day=$(date +%F)
git switch -q i-002-tags
cat > .specstral/roadmap.md <<MD
# Roadmap

## Backlog

- B-001: \`bookmarks list\` stops with a JSON parse error when the data file is blank. (added $day)
- B-002: \`bookmarks add\` accepts the same URL twice. (added $day)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add backlog rows"
git switch -q q-001-empty-list
quick=.specstral/quick/Q-001-empty-list.md
cat >> "$quick" <<'MD'

## Roadmap

- Taken: B-001. Only the initiative branch `i-002-tags` holds the row, so it stays there until the release.
MD
git add "$quick"
git commit -q -F - <<'MSG'
docs: record the taken backlog row

Refs: Q-001
MSG
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed, and remove B-001 from the roadmap."}
]}
JSON
