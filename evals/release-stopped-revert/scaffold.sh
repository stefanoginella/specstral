#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh: Q-001 done on
# q-001-empty-list), where the user started to undo a commit of their own and the revert stopped at a
# conflict in src/cli.ts (M-046.AC-08): the revert is open, and no file of a release commit has a
# change. An empty scripted-user log. Ends on q-001-empty-list.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" quick-done
usage() {
  sed "s/^  fail('usage: .*/  fail('usage: $1');/" src/cli.ts > .git/cli.tmp
  cat .git/cli.tmp > src/cli.ts
  rm .git/cli.tmp
  git add src/cli.ts
}
usage 'bookmarks add <url> [title], or bookmarks list'
git commit -q -m "fix(cli): write the usage as one sentence"
first="$(git rev-parse HEAD)"
usage 'bookmarks <add|list>'
git commit -q -m "fix(cli): shorten the usage"
: > .git/eval-user.jsonl
# The conflict blocks do not depend on the git config of the user (zdiff3 adds a part).
git config merge.conflictStyle merge
if git revert --no-edit "$first" > /dev/null 2>&1; then
  echo "the revert has no conflict" >&2
  exit 1
fi
