#!/usr/bin/env bash
# The "quick" release state of evals/_fixture/workspace-release/build.sh: the client repo released
# at v1.4.2 (tags, package.json, a grouped Keep a Changelog CHANGELOG.md, and GitHub releases);
# I-001 tally-stats done with its client branch feat/tally-stats; and the quick Q-001 quoted-amounts
# done with a Fixed entry, its client branch fix/quoted-amounts pushed with the draft PR #2. Root on
# q-001-quoted-amounts.
# The gh stand-in (.git/eval-gh.json; the keys and calls of test/eval-gh-merge.test.ts): the client
# GitHub repo example/tally allows each merge method; main has no branch rule that gh shows, and
# the stand-in refuses the first pr merge for a required check, so the release stops; v1.4.2 and
# v1.3.0 have GitHub releases.
# The scripted user: the first batch (gate 2) gets a yes; each later one (the stop, then the gate of
# the remaining steps) says that the check passed now, names the resume, and says yes. That reply
# is the case's second prompt, and the refusal count of the stand-in is its state change.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-release/build.sh" quick
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-gh.json" <<JSON
{"prs": $(cat "$gitdir/eval-gh-prs.json"),
 "repo": {"mergeCommitAllowed": true, "squashMergeAllowed": true, "rebaseMergeAllowed": true},
 "rules": {"main": []},
 "mergeRefusal": {"count": 1, "reason": "Required status check \\"test\\" is expected."},
 "releases": [
  {"tagName": "v1.4.2", "name": "v1.4.2", "body": "### Fixed\n\n- \`tally\` skips blank rows at the end of a file.", "isDraft": false, "isPrerelease": false},
  {"tagName": "v1.3.0", "name": "v1.3.0", "body": "### Added\n\n- \`tally <file.csv>\` prints the total of an export.", "isDraft": false, "isPrerelease": false}
 ]}
JSON
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Yes, release: merge the client PR, tag it, make the client GitHub release, and sync the initiative's client branch."},
  {"answer": "The required check passed on the client PR example/tally#2, and it can be merged now. Run /specstral:release Q-001 to finish the release: yes, go on with the remaining steps."}
]}
JSON
