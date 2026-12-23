#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), without the unmerged
# i-002-tags branch, so no initiative branch is active and the run starts on main. roadmap.md on
# main gets a sound ## Next (Folders, naming B-003 and B-004, then Export, naming B-005), the
# ## Later row Import, and a ## Backlog where B-003 (add to a folder) and B-004 (list one folder)
# are related but no duplicates (Q-030). The scripted user asks, in words, to merge B-004 into
# B-003 (keep B-003), so the case passes whether or not the session proposes the merge itself, and
# then says yes. The triage listing stand-in writes .git/eval-triage.txt after each git write, with
# the body of each commit.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Folders: put each bookmark in one folder and list one folder at a time (B-003, B-004)
- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it comes after Folders (B-005)

## Later

- Import: read bookmarks from an HTML export file, once Export has shipped.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: `bookmarks list --folder <name>` prints only the links of that folder (added 2026-11-22)
- B-005: The export writes the folder of each bookmark as an HTML heading (added 2026-11-22)
MD
bash "$(dirname "$0")/../_fixture/checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"

# The triage listing stand-in: the base is the head of each branch now.
gitdir=$(git rev-parse --absolute-git-dir)
git for-each-ref --format='%(refname:short) %(objectname)' refs/heads > "$gitdir/eval-triage-base"
: > "$gitdir/eval-root-listing"
cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# The triage listing stand-in (M-030, with the commit body of Q-030): the eval git tool runs it
# before each commit and, with eval-root-listing in the git dir, after each root write. It writes
# eval-triage.txt in the git dir for the graders, as no grader runs a command:
#   head: <branch>, or detached
#   changed-branch: <branch>: each branch of eval-triage-base whose head moved or is gone
#   new-branch: <branch>: each branch that eval-triage-base does not hold
#   commit: <branches that hold it> | <subject>: each commit since the base heads, oldest first,
#     then one `file: <path>` line per file that it changes (against its first parent), then one
#     `body: <line>` line per non-blank line of its body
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
    git log -1 --format=%b "$c" | sed '/^[[:space:]]*$/d; s/^/body: /'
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
  {"batch": 1, "answer": "Merge B-004 into B-003: keep B-003 with one merged text (add a link to a folder, and list only the links of one folder), and remove B-004. Keep the rest of your proposal."},
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
