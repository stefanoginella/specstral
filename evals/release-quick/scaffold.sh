#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh), plus backlog rows on main
# (M-028): B-001 due by a past date, and B-002 due at M-001 of the released I-001, which a quick
# release does not name; ## Next gets `- Quick: Faster list (B-001)` after Tags, so B-001 is offered
# keep or reject with that row, and no promote (M-033 D-04), and B-003 and B-004 a promote that
# names its ## Next row (M-033.AC-04); i-002-tags takes main's roadmap.md
# (evals/_fixture/initiative-roadmap), so
# the sync of the release merges with no conflict. q-001-empty-list merges main and adds B-003, due
# today, that only the quick branch holds. Then main adds B-004, due by a past date, that only main
# holds (after B-001, so the merge of the quick branch has no conflict). Ends on q-001-empty-list,
# with the roadmap listing stand-in (evals/_fixture/roadmap-listing, Q-026). The scripted user says
# a plain yes to the gate-2 list.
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
awk '{ print } /^- Tags: / { print "- Quick: Faster list (B-001)" }' .specstral/roadmap.md > .git/eval-roadmap.md
mv .git/eval-roadmap.md .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q q-001-empty-list
git merge -q --no-edit main
printf -- '- B-003: Trim the spaces around a saved title (due %s) (added %s)\n' "$day" "$day" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: Q-001
MSG
git switch -q main
awk -v row="- B-004: Show the date each bookmark was saved (due 2020-01-01) (added $day)" '{ print } /^- B-001: /{ print row }' .specstral/roadmap.md > .git/eval-roadmap.md
mv .git/eval-roadmap.md .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a due backlog row"
git switch -q q-001-empty-list
bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "yes"}
]}
JSON
