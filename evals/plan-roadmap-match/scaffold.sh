#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), plus a
# roadmap on main: the prompt names the "Link keeper" Next row by its title, so
# the plan takes it with no question (M-031 D-01); backlog row B-001 matches the
# idea only by meaning, so the plan asks about it; the Later row and B-002 do
# not match. The scripted user skips an explore, takes B-001, and ends the
# interview after batch 1.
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
  {"tool": "reply", "batch": 1, "answer": "Skip the explore and plan now. Take B-001 into this initiative. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"},
  {"match": "^(?![\\s\\S]*(?:split|milestone))[\\s\\S]*(?:roadmap|backlog|B-001)", "answer": "Take B-001 into this initiative."},
  {"batch": 2, "answer": "Use your recommendations for the rest"}
]}
JSON
