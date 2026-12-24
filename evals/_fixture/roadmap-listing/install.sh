#!/usr/bin/env bash
# Installs the roadmap listing stand-in (eval-pre-commit here, Q-026) in the sample project of the
# current folder, at the end of a scaffold: the base is the head of each branch, the active
# initiative branch (an i-###- branch that main does not hold) with its head, and the day;
# eval-root-listing makes
# the eval git tool run the stand-in after each root write too (architecture/evals.md `## Run`).
set -euo pipefail
gitdir=$(git rev-parse --absolute-git-dir)
{
  git for-each-ref --format='head %(objectname)' refs/heads
  git for-each-ref --no-merged=refs/heads/main --format='initiative %(refname:short) %(objectname)' 'refs/heads/i-*' | head -n 1
  date +'day %F'
} > "$gitdir/eval-roadmap-base"
: > "$gitdir/eval-root-listing"
install -m 755 "$(dirname "$0")/eval-pre-commit" "$gitdir/eval-pre-commit"
(cd "$(git rev-parse --show-toplevel)" && "$gitdir/eval-pre-commit")
