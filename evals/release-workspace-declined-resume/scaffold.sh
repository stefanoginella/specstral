#!/usr/bin/env bash
# The "declined" release state of evals/_fixture/workspace-release/build.sh: the release of I-001
# tally-stats whose user declined the client merge stopped after its root release commit: the
# client release commit `chore: release v1.5.0` on feat/tally-stats, pushed (the draft PR #1); on
# i-001-tally-stats the root release commit `chore: release v0.1.0` (I-001 released, the client
# release commit in M-001's ## Client commits, its D-02 row `client merge declined`, and the
# roadmap.md manual action); no root merge and no root tag. The client main and tags are those of
# v1.4.2.
# The gh stand-in (.git/eval-gh.json): the client GitHub repo example/tally allows each merge
# method; main has no branch rule; v1.4.2 and v1.3.0 have GitHub releases. The scripted user says
# yes to the remaining steps.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-release/build.sh" declined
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
  {"answer": "Yes, finish the release as recorded: the client team still merges and tags the client PR."}
]}
JSON
