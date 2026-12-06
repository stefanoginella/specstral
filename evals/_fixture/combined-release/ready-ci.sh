#!/usr/bin/env bash
# The state of the single release cases with CI on the ready event (Q-025), in the current folder:
# the "two" state of build.sh (Q-001 done on q-001-empty-list, Q-002 done on q-002-count, I-002
# active on i-002-tags, origin the GitHub repo example/bookmarks with its pushes in
# .git/eval-root-remote.git), and then:
#   - on main, pushed: .github/workflows/ci.yml, the workflow CI, which runs only on a
#     pull_request into main of type ready_for_review (a draft PR, and a push to it, start none);
#   - the quick PR #1 of q-001-empty-list a draft, so `gh pr ready` sends the ready event;
#   - readyRuns in .git/eval-gh.json: `gh pr ready` of the draft PR starts one finished run of CI on
#     its head, with the conclusion of the argument (success|failure; a failure has a failed test
#     line as its log), as the header of scripts/eval-tools/gh/cli.ts says;
#   - the listing base again, of the new main.
# Usage: ready-ci.sh success|failure. Ends on main. The case scaffold writes the scripted user.
set -euo pipefail
conclusion=${1:-}
case "$conclusion" in
  success | failure) ;;
  *) echo "usage: ready-ci.sh success|failure" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash "$here/build.sh" two
gitdir="$(git rev-parse --absolute-git-dir)"
url=https://github.com/example/bookmarks.git
mkdir -p .github/workflows
cat > .github/workflows/ci.yml <<'YAML'
name: CI
on:
  pull_request:
    branches: [main]
    types: [ready_for_review]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm test
YAML
git add .github/workflows/ci.yml
git commit -q -F - <<'MSG'
ci: run the tests when a pull request is ready for review
MSG
git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q origin main
node "$here/ready-ci.mjs" "$gitdir/eval-gh.json" "$conclusion"
: > "$gitdir/eval-gh.jsonl"
EVAL_LISTING=1 "$gitdir/eval-pre-commit" --base
rm -f "$gitdir/eval-release.txt"
