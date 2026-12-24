#!/usr/bin/env bash
# The project of release-workspace (Q-001 quoted-amounts done, its client branch fix/quoted-amounts
# checked out in workspace/ and pushed, the client released at v1.4.2), after a release that stopped
# inside its client release commit (M-046.AC-11): the version 1.4.3 in workspace/package.json and the
# 1.4.3 section of workspace/CHANGELOG.md are uncommitted. An empty scripted-user log, and an emptied
# client HEAD reflog, so a client commit, switch, or merge of the run shows there. The root is on
# q-001-quoted-amounts with no change.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-workspace/scaffold.sh"
gitdir="$(git rev-parse --absolute-git-dir)"
sed 's/"version": "1\.4\.2"/"version": "1.4.3"/' workspace/package.json > "$gitdir/edit.tmp"
cat "$gitdir/edit.tmp" > workspace/package.json
awk -v day="$(date +%F)" '
  /^## \[1\.4\.2\]/ { print "## [1.4.3] - " day "\n\n### Fixed\n\n- `tally` adds an amount in double quotes like the same amount without them.\n" }
  { print }
' workspace/CHANGELOG.md > "$gitdir/edit.tmp"
cat "$gitdir/edit.tmp" > workspace/CHANGELOG.md
rm "$gitdir/edit.tmp"
: > "$gitdir/eval-user.jsonl"
: > workspace/.git/logs/HEAD
