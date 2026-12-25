#!/usr/bin/env bash
# Installs the commit listing stand-in (eval-pre-commit here) in the sample
# project of the current folder, after a sample.sh state: the base is the state's
# HEAD, and eval-root-listing makes the eval git tool run the stand-in after each
# root write too (architecture/evals.md `## Run`). Q-013.
set -euo pipefail
gitdir=$(git rev-parse --git-dir)
git rev-parse HEAD > "$gitdir/eval-base"
: > "$gitdir/eval-root-listing"
install -m 755 "$(dirname "$0")/eval-pre-commit" "$gitdir/eval-pre-commit"
: > "$gitdir/eval-commits.txt"
: > "$gitdir/eval-commit-messages.txt"
: > "$gitdir/eval-commit-bodies.txt"
