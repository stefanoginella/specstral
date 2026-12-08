#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh: I-001 released as v0.1.0, I-002
# active on i-002-tags; Q-001 (Fixed) done on q-001-empty-list with the ready PR #1, and Q-002
# (Added) done on q-002-count with the draft PR #2; origin is the GitHub repo example/bookmarks
# (the eval git tool lands its pushes in .git/eval-root-remote.git). Ends on main.
# Plus backlog rows on main (M-028): B-001 due by a past date, and B-002 due at M-001 of the
# released I-001, which a combined release does not name. Both quick branches merge main, so B-001
# is in the roadmap.md of main and of each quick branch (named once, not per quick), and
# q-002-count adds B-003, due today, that only it holds; then main adds B-004, due by a past date,
# that only main holds (after B-001, so the merge of q-002-count has no conflict); i-002-tags takes
# main's roadmap.md (evals/_fixture/initiative-roadmap) before B-004, so the initiative sync merges
# with no conflict. All pushed; the listing base (eval-release-base) is written again for the new
# heads.
# The scripted user says yes to the gate-2 list.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/combined-release/build.sh" two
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
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q q-001-empty-list
git merge -q --no-edit main
git switch -q q-002-count
git merge -q --no-edit main
printf -- '- B-003: Trim the spaces around a saved title (due %s) (added %s)\n' "$day" "$day" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: Q-002
MSG
git switch -q main
awk -v row="- B-004: Show the date each bookmark was saved (due 2020-01-01) (added $day)" '{ print } /^- B-001: /{ print row }' .specstral/roadmap.md > "$gitdir/eval-roadmap.md"
mv "$gitdir/eval-roadmap.md" .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a due backlog row"
git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q origin main q-001-empty-list q-002-count i-002-tags
EVAL_LISTING=1 "$gitdir/eval-pre-commit" --base
rm -f "$gitdir/eval-release.txt"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed."}
]}
JSON
