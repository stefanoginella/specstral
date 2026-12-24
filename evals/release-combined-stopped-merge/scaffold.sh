#!/usr/bin/env bash
# The "two" state of evals/_fixture/combined-release/build.sh (Q-001 on q-001-empty-list and Q-002 on
# q-002-count, both done; the PRs #1 and #2; origin example/bookmarks), where main then got a fix that
# changes the lines of Q-001 in src/store.ts (evals/_fixture/conflicting-main), pushed; the base of
# the listing is main with it. Then the combined release that stopped at its first merge
# (M-046.AC-09, M-046.AC-10): release-q-001-q-002 is at the head of main with no commit of its own
# and not pushed, and the merge of q-001-empty-list into it is open, with a conflict in src/store.ts
# and nothing solved. Ends on the release branch.
# The scripted user cancels the merge first. The second answer, to the conflict question, keeps both
# quicks and holds no yes, so it approves no list. Each later answer is a yes to the list, and it
# solves the conflict, because the release meets it again.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/combined-release/build.sh" two
gitdir="$(git rev-parse --absolute-git-dir)"
bash "$here/../_fixture/conflicting-main/commit.sh"
git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$(cat "$gitdir/eval-root-push-url")" push -q origin main
EVAL_LISTING=1 "$gitdir/eval-pre-commit" --base
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Cancel the merge, then go on with the release."},
  {"batch": 2, "answer": "Keep both quicks, and resolve the conflict of Q-001 with main at its merge."},
  {"answer": "Yes. In src/store.ts, keep both fixes: skip the byte order mark, and read an empty file as no bookmarks."}
]}
JSON
git switch -q -c release-q-001-q-002 main
# The conflict blocks do not depend on the git config of the user (zdiff3 adds a part).
git config merge.conflictStyle merge
if git merge -q --no-ff --no-edit q-001-empty-list > /dev/null 2>&1; then
  echo "the merge of q-001-empty-list has no conflict" >&2
  exit 1
fi
rm -f "$gitdir/eval-release.txt"
