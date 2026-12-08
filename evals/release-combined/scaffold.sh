#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh: I-001 released as v0.1.0, I-002
# active on i-002-tags; Q-001 (Fixed) done on q-001-empty-list with the ready PR #1, and Q-002
# (Added) done on q-002-count with the draft PR #2; origin is the GitHub repo example/bookmarks
# (the eval git tool lands its pushes in .git/eval-root-remote.git). Ends on main.
# Plus backlog rows on main, pushed (M-028): B-001 due by a past date, which both quick branches see
# through main, and B-002 due at M-001 of the released I-001, which a combined release does not
# name; the listing base (eval-release-base) is written again for the new main.
# The scripted user says yes to the gate-2 list.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/combined-release/build.sh" two
gitdir="$(git rev-parse --absolute-git-dir)"
url=https://github.com/example/bookmarks.git
day=$(date +%F)
cat >> .specstral/roadmap.md <<MD

## Backlog

- B-001: Measure how long list takes with ten thousand bookmarks (due 2020-01-01) (added $day)
- B-002: Print the list as JSON (due M-001) (added $day)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add roadmap rows"
git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q origin main
EVAL_LISTING=1 "$gitdir/eval-pre-commit" --base
rm -f "$gitdir/eval-release.txt"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed."}
]}
JSON
