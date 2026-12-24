#!/usr/bin/env bash
# The project of release-stopped-merge (Q-001 done on q-001-empty-list; main has a fix that changes
# the same lines of src/store.ts, its own release v0.1.1, and the row B-001), where the user canceled
# the merge and started a rebase of q-001-empty-list onto main, which stopped at the code commit of
# Q-001 with a conflict in src/store.ts (M-046.AC-08). HEAD is detached at a middle commit, before the
# one that closed Q-001, so `specstral status` shows Q-001 as defined and names /specstral:quick. No
# file of a release commit has a change. An empty scripted-user log, and no scripted answer.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-stopped-merge/scaffold.sh"
git merge --abort
rm .git/eval-user.json
: > .git/eval-user.jsonl
if git rebase main > /dev/null 2>&1; then
  echo "the rebase has no conflict" >&2
  exit 1
fi
"$here/../../plugin/bin/specstral" status Q-001 | grep '^Q-001 defined' > /dev/null
