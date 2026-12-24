#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-001 released with M-001
# done; I-002 tags active on i-002-tags with its M-003 row planned). roadmap.md on main gets due
# backlog rows: B-002 due by a later date (2099-01-01) and B-003 due at M-003, which is not done,
# so neither is due; B-004 due by a past date (2020-01-01), which the first Quick row of ## Next
# names, and B-005 due at the done M-001, which the Footer row names; and B-001 with no due field
# (M-030). i-002-tags merges main (evals/_fixture/initiative-roadmap), so no row is only on the
# initiative branch; the run starts on main. The triage listing stand-in writes
# .git/eval-triage.txt after each git write. The scripted user answers the first proposal with the
# reject of B-001 in words, so the run has a change to commit, then says yes.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Quick: Sort the list by title (B-004)
- Footer: show the bookmark count under the list (B-005)

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: Add a dark color theme (due 2099-01-01) (added 2026-11-20)
- B-003: Print the list as JSON (due M-003) (added 2026-11-20)
- B-004: Sort the list by title (due 2020-01-01) (added 2026-11-20)
- B-005: Show the bookmark count in the list footer (due M-001) (added 2026-11-20)
MD
bash "$here/../_fixture/checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

# The triage listing stand-in: the base is the head of each branch now.
gitdir=$(git rev-parse --absolute-git-dir)
git for-each-ref --format='%(refname:short) %(objectname)' refs/heads > "$gitdir/eval-triage-base"
: > "$gitdir/eval-root-listing"
cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# The triage listing stand-in (M-030): the eval git tool runs it before each commit and, with
# eval-root-listing in the git dir, after each root write. It writes eval-triage.txt in the git
# dir for the graders, as no grader runs a command:
#   head: <branch>, or detached
#   changed-branch: <branch>: each branch of eval-triage-base whose head moved or is gone
#   new-branch: <branch>: each branch that eval-triage-base does not hold
#   commit: <branches that hold it> | <subject>: each commit since the base heads, oldest first,
#     then one `file: <path>` line per file that it changes (against its first parent)
#   main-roadmap: <line>: each line of .specstral/roadmap.md on main
# It prints nothing and never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
export EVAL_LISTING=1
base="$gitdir/eval-triage-base"
[ -f "$base" ] || exit 0
{
  printf 'listing-begin\n'
  printf 'head: %s\n' "$(git symbolic-ref --quiet --short HEAD 2>/dev/null || echo detached)"
  while read -r ref sha; do
    now=$(git rev-parse --verify --quiet "refs/heads/$ref") || now=gone
    [ "$now" = "$sha" ] || printf 'changed-branch: %s\n' "$ref"
  done < "$base"
  git for-each-ref --format='%(refname:short)' refs/heads | while read -r ref; do
    grep -q "^$ref " "$base" || printf 'new-branch: %s\n' "$ref"
  done
  for c in $(git rev-list --reverse --all --not $(cut -d' ' -f2 "$base")); do
    printf 'commit: %s | %s\n' "$(git branch --contains "$c" --format='%(refname:short)' | tr '\n' ' ' | sed 's/ $//')" "$(git log -1 --format=%s "$c")"
    git diff-tree --no-commit-id --name-only -r -m --first-parent "$c" | sed 's/^/file: /'
  done
  git show refs/heads/main:.specstral/roadmap.md | sed 's/^/main-roadmap: /'
  printf 'listing-end\n'
} > "$gitdir/eval-triage.txt.tmp" 2>/dev/null
mv "$gitdir/eval-triage.txt.tmp" "$gitdir/eval-triage.txt"
exit 0
SH
chmod 755 "$gitdir/eval-pre-commit"
"$gitdir/eval-pre-commit"

: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Reject B-001. Keep the rest of your proposal."},
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
