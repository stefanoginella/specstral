#!/usr/bin/env bash
# Installs the triage listing stand-in (eval-pre-commit here, M-032) in the sample project of the
# current folder, at the end of a triage input scaffold: the base is the head of each branch now;
# eval-root-listing makes the eval git tool run the stand-in after each root write too
# (architecture/evals.md `## Run`). Then the first listing, and an empty scripted-user log
# .git/eval-user.jsonl, so a grader on it reads a file in a run that asks nothing. The case
# scaffold writes the scripted user.
set -euo pipefail
gitdir=$(git rev-parse --absolute-git-dir)
git for-each-ref --format='%(refname:short) %(objectname)' refs/heads > "$gitdir/eval-triage-base"
: > "$gitdir/eval-root-listing"
install -m 755 "$(dirname "${BASH_SOURCE[0]}")/eval-pre-commit" "$gitdir/eval-pre-commit"
(cd "$(git rev-parse --show-toplevel)" && "$gitdir/eval-pre-commit")
: > "$gitdir/eval-user.jsonl"
