#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), plus
# two backlog rows on main: B-001 matches the idea of the prompt (the empty
# data file crash of quick-small-fix), B-002 does not. The scripted user
# approves at gate 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat >> .specstral/roadmap.md <<'MD'

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes). (added 2026-11-20)
- B-002: `bookmarks add` accepts the same URL twice. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Yes, approve."}
]}
JSON
