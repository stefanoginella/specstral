#!/usr/bin/env bash
# Installs the behavior listing stand-in (eval-pre-commit here, M-043) in the sample project of the
# current folder, at the end of a scaffold: install.sh <behavior script> [<code repo folder>]. The
# base is the HEAD of the code repo; a stand-in that the state already has runs first. It writes no
# listing, so each grader reads one that the run wrote.
set -euo pipefail
gitdir=$(git rev-parse --absolute-git-dir)
repo="${2:-.}"
if [ -f "$gitdir/eval-pre-commit" ]; then mv "$gitdir/eval-pre-commit" "$gitdir/eval-pre-commit-first"; fi
printf '%s\n' "$repo" > "$gitdir/eval-behavior-repo"
git -C "$repo" rev-parse HEAD > "$gitdir/eval-behavior-base"
: > "$gitdir/eval-root-listing"
install -m 755 "$1" "$gitdir/eval-behavior"
install -m 755 "$(dirname "$0")/eval-pre-commit" "$gitdir/eval-pre-commit"
