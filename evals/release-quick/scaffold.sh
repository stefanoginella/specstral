#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), plus backlog rows on main
# (M-028): B-001 due by a past date, and B-002 due at M-001 of the released I-001, which a quick
# release does not name. With the roadmap listing stand-in (evals/_fixture/roadmap-listing, Q-026).
# The scripted user says a plain yes to the gate-2 list.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" quick-done
day=$(date +%F)
git switch -q main
cat >> .specstral/roadmap.md <<MD

## Backlog

- B-001: Measure how long list takes with ten thousand bookmarks (due 2020-01-01) (added $day)
- B-002: Print the list as JSON (due M-001) (added $day)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
# The I-002 plan removed roadmap.md on i-002-tags, so the sync of the release (git merge main
# there) would stop on a modify/delete conflict; i-002-tags merges main now and takes main's file.
git switch -q i-002-tags
git merge -q --no-edit main >/dev/null 2>&1 || true
git show main:.specstral/roadmap.md > .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q --no-edit
git switch -q q-001-empty-list
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "yes"}
]}
JSON
