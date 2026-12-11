#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh: I-001 released as v0.1.0, I-002
# active on i-002-tags; Q-001 (Fixed) done on q-001-empty-list with the ready PR #1, and Q-002
# (Added) done on q-002-count with the draft PR #2; origin is the GitHub repo example/bookmarks
# (the eval git tool lands its pushes in .git/eval-root-remote.git). Ends on main.
# Plus backlog rows on main (M-028): B-001 due by a past date, B-002 due at M-001 of the
# released I-001, which a combined release does not name, and B-005, added before the v0.1.0
# release with no due field (M-033.AC-01: not named, kept as it is); ## Next gets
# `- Quick: Faster list (B-001)` after Tags (M-033 D-04: B-001 gets keep or reject, with that row;
# M-033.AC-06: it leaves when B-001 is rejected).
# Both quick branches merge main, so B-001
# is in the roadmap.md of main and of each quick branch (named once, not per quick), and
# q-002-count adds B-003, due today, that only it holds; then main adds B-004, due by a past date,
# that only main holds (after B-001, so the merge of q-002-count has no conflict); i-002-tags takes
# main's roadmap.md (evals/_fixture/initiative-roadmap) before B-004, so the initiative sync merges
# with no conflict. All pushed; the listing base (eval-release-base) is written again for the new
# heads. Then eval-pre-commit runs the combined release listing stand-in, then the roadmap listing
# stand-in (evals/_fixture/roadmap-listing, Q-026), for the main roadmap graders of M-033.
# The scripted user says yes to the gate-2 list, rejects B-001, promotes B-004 as an initiative row
# (M-033.AC-05: the other form on the user's reply; B-004 stays in ## Backlog without its due
# group), and keeps B-003 (unchanged with its due field).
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
- B-005: Show a usage hint for each command (added 2026-10-01)
MD
awk '{ print } /^- Tags: / { print "- Quick: Faster list (B-001)" }' .specstral/roadmap.md > "$gitdir/eval-roadmap.md"
mv "$gitdir/eval-roadmap.md" .specstral/roadmap.md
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
mv "$gitdir/eval-pre-commit" "$gitdir/eval-release-listing"
bash "$here/../_fixture/roadmap-listing/install.sh"
mv "$gitdir/eval-pre-commit" "$gitdir/eval-roadmap-listing"
cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# The combined release listing stand-in, then the roadmap listing stand-in. It prints nothing and
# never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
"$gitdir/eval-release-listing" "$@"
"$gitdir/eval-roadmap-listing"
exit 0
SH
chmod 755 "$gitdir/eval-pre-commit"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release Q-001 and Q-002 together as listed. For the due backlog rows: reject B-001, promote B-004 as an initiative row (not a Quick: row), and keep B-003."}
]}
JSON
