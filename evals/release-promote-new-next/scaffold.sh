#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), as in release-quick, but
# main's roadmap.md has no ## Next section (M-033 D-07, F-34): ## Later holds the Import row, and
# ## Backlog one row, B-001, due by a past date. q-001-empty-list merges main, so neither branch has
# a ## Next; i-002-tags takes main's roadmap.md (evals/_fixture/initiative-roadmap), so the sync of
# the release merges with no conflict. Ends on q-001-empty-list, with the roadmap listing stand-in
# (evals/_fixture/roadmap-listing, Q-026). The scripted user says yes and promotes B-001, so the
# release commit creates ## Next where the roadmap template puts it, before ## Later (M-033.AC-05).
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" quick-done
git switch -q main
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Later

- Import: read bookmarks from a browser export file.

## Backlog

- B-001: Warn when a saved link has no https scheme (due 2020-01-01) (added 2026-11-02)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q q-001-empty-list
git merge -q --no-edit main
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed, and promote B-001."}
]}
JSON
