#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-002 tags active on
# i-002-tags). roadmap.md on main gets a ## Next whose order breaks a stated dependency (Export
# needs Folders first) and ## Backlog rows B-001 to B-005, B-005 a duplicate of B-002 that says so;
# i-002-tags merges main (evals/_fixture/initiative-roadmap), then adds B-006, a backlog row that
# only the initiative branch holds. The run starts on i-002-tags with a clean working tree (M-030).
# The triage listing stand-in writes .git/eval-triage.txt after each git write. The scripted user
# says yes.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it needs the Folders initiative first (B-004)
- Folders: put each bookmark in one folder and list one folder at a time (B-003)

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: The export writes the folder of each bookmark as an HTML heading (added 2026-11-21)
- B-005: `bookmarks add` with no URL should print the usage line (the same as B-002, added twice by mistake) (added 2026-11-22)
MD
bash "$here/../_fixture/checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

git switch -q i-002-tags
printf -- '- B-006: `bookmarks list` shows the tags of each bookmark after its title (added 2026-11-23)\n' >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: I-002
MSG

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
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
