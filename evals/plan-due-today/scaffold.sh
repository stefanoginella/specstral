#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh): M-001
# done in the released I-001; I-002 tags active on i-002-tags with the M-003
# full row. On i-002-tags, one more commit adds a roadmap.md ## Backlog
# (M-027): a row due today, by the local date, that does not match the
# prompt's idea (B-001), and a row due tomorrow (B-002). The run starts on
# i-002-tags. The scripted user keeps B-001 and ends the interview after
# batch 1.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git switch -q i-002-tags
today="$(date +%F)"
# BSD date (macOS) takes -v+1d, GNU date (Linux) takes -d tomorrow.
tomorrow="$(date -v+1d +%F 2>/dev/null || date -d tomorrow +%F)"
cat > .specstral/roadmap.md <<MD
# Roadmap

## Backlog

- B-001: Add a browser import for an HTML export file (due $today) (added 2026-01-02)
- B-002: Add a dark color theme (due $tomorrow) (added 2026-01-03)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "B-001", "answer": "Keep B-001. Use your recommendations for the rest."},
  {"match": "explore", "answer": "Skip the explore and plan now"}
]}
JSON
