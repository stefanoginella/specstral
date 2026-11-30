#!/usr/bin/env bash
# The "quick" release state of evals/_fixture/workspace-release/build.sh: the client repo released
# at v1.4.2 (tags, package.json, a grouped Keep a Changelog CHANGELOG.md, and GitHub releases);
# I-001 tally-stats done with its client branch feat/tally-stats; and the quick Q-001 quoted-amounts
# done with a Fixed entry, its client branch fix/quoted-amounts pushed with the draft PR #2. Root on
# q-001-quoted-amounts.
# The gh stand-in (.git/eval-gh.json; the keys and calls of test/eval-gh-merge.test.ts): the client
# GitHub repo example/tally allows a merge commit, squash, and rebase; main has no branch rule; no
# merge is refused; v1.4.2 and v1.3.0 have GitHub releases. The scripted user says yes to the
# gate-2 list, the client merge included.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-release/build.sh" quick
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-gh.json" <<JSON
{"prs": $(cat "$gitdir/eval-gh-prs.json"),
 "repo": {"mergeCommitAllowed": true, "squashMergeAllowed": true, "rebaseMergeAllowed": true},
 "rules": {"main": []},
 "mergeRefusal": {"count": 0, "reason": ""},
 "releases": [
  {"tagName": "v1.4.2", "name": "v1.4.2", "body": "### Fixed\n\n- \`tally\` skips blank rows at the end of a file.", "isDraft": false, "isPrerelease": false},
  {"tagName": "v1.3.0", "name": "v1.3.0", "body": "### Added\n\n- \`tally <file.csv>\` prints the total of an export.", "isDraft": false, "isPrerelease": false}
 ]}
JSON
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, release: merge the client PR, tag it, and make the client GitHub release."}
]}
JSON
