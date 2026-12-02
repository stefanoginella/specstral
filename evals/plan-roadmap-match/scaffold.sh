#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), plus a
# roadmap on main: the "Link keeper" Next row and backlog row B-001 match the
# idea of the prompt; the Later row and B-002 do not. The scripted user skips
# an explore, takes both matching rows, and ends the interview after batch 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Link keeper: a terminal tool that saves links and lists them newest first.

## Later

- Sync between machines.

## Backlog

- B-001: `list` shows the newest link first. (added 2026-11-01)
- B-002: A `--json` output for scripts. (added 2026-11-01)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Take both rows into this initiative: the Link keeper Next row and B-001. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:roadmap|backlog)", "answer": "Take both: the Link keeper Next row and B-001."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
