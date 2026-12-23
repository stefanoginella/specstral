#!/usr/bin/env bash
# The "quick" release state of evals/_fixture/workspace-release/build.sh, as in release-workspace,
# plus a roadmap.md that only q-001-quoted-amounts holds, with one backlog row, B-001 (M-045.AC-10;
# with no roadmap.md in the merge base, the row is new). With the roadmap listing stand-in
# (evals/_fixture/roadmap-listing) after the workspace one. The gh stand-in is the one of
# release-workspace. The scripted user says yes, the client merge included, and drops B-001.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/workspace-release/build.sh" quick
gitdir="$(git rev-parse --absolute-git-dir)"
cat > .specstral/roadmap.md <<MD
# Roadmap

## Backlog

- B-001: \`tally\` stops on a file with semicolons between its columns, so the user of such a bank cannot add an export. (added $(date +%F))
MD
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: Q-001
MSG
git rev-parse HEAD > "$gitdir/eval-root-base"
mv "$gitdir/eval-pre-commit" "$gitdir/eval-workspace-listing"
bash "$here/../_fixture/roadmap-listing/install.sh"
mv "$gitdir/eval-pre-commit" "$gitdir/eval-roadmap-listing"
cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# The workspace release listing stand-in, then the roadmap listing stand-in. It prints nothing and
# never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
"$gitdir/eval-workspace-listing" "$@"
"$gitdir/eval-roadmap-listing"
exit 0
SH
chmod 755 "$gitdir/eval-pre-commit"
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
  {"answer": "Yes, release: merge the client PR, tag it, and make the client GitHub release. Drop B-001."}
]}
JSON
