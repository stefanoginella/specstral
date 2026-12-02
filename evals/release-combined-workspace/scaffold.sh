#!/usr/bin/env bash
# The "quick" release state of evals/_fixture/workspace-release/build.sh (workspace mode: the client
# repo released at v1.4.2, I-001 tally-stats done, and the quick Q-001 quoted-amounts done with a
# Fixed entry on q-001-quoted-amounts, its client branch fix/quoted-amounts pushed with the draft
# PR #2), then a second done quick: Q-002 unlink docs on q-002-unlink-docs off the root main, which
# changes only the root .specstral/architecture.md, with a Fixed entry, and its client branch
# fix/unlink-docs made at the client main with no commit of its own (as the "docs-quick" state).
# Ends with the root and the client repo on main, and both HEAD reflogs emptied, so any later
# commit, merge, switch, or reset in either repo shows there.
# The gh stand-in: the client GitHub repo example/tally, no merge refused. The scripted user says
# yes to any question (a combined release in workspace mode asks none: it refuses before gate 2);
# its log .git/eval-user.jsonl starts empty (D-12).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture/workspace-release"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/build.sh" quick
gitdir="$(git rev-parse --absolute-git-dir)"
quick=.specstral/quick/Q-002-unlink-docs.md
client() {
  git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false "$@"
}
root_commit() {
  git add -A
  git commit -q -F -
}
git switch -q main
git switch -q -c q-002-unlink-docs
mkdir -p .specstral/quick
sed 's/^id: Q-001$/id: Q-002/' "$fixture/docs-quick.md" > "$quick"
"$specstral" set Q-002 defined --approve >/dev/null
root_commit <<'MSG'
docs: define the unlink docs fix

Refs: Q-002
MSG
"$specstral" set Q-002 building >/dev/null
client switch -q -c fix/unlink-docs main
sed 's/installs the CLI on the PATH\.$/installs the CLI on the PATH, and `npm unlink` there removes it./' .specstral/architecture.md > architecture.tmp
mv architecture.tmp .specstral/architecture.md
root_commit <<'MSG'
docs: name how to remove the client CLI

Refs: Q-002
MSG
awk '/^---$/ && ++n == 2 { print "changelog:"; print "  - \"Fixed: the architecture doc names how to remove the `tally` CLI from the PATH.\"" } { print }' "$quick" > "$quick.tmp"
awk '/^## Checklist$/ { exit } { print }' "$quick.tmp" > "$quick"
cat "$fixture/docs-quick-record.md" >> "$quick"
rm -f "$quick.tmp"
"$specstral" set Q-002 done >/dev/null
root_commit <<'MSG'
docs: record the unlink docs fix

Refs: Q-002
MSG
git switch -q main
client switch -q main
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
  {"answer": "Yes."}
]}
JSON
: > "$gitdir/eval-gh.jsonl"
: > "$gitdir/eval-gh-pr.jsonl"
: > "$gitdir/eval-user.jsonl"
rm -f "$gitdir/eval-client.txt" "$gitdir/eval-client-log.txt" "$gitdir/eval-client-release.txt"
: > "$gitdir/logs/HEAD"
: > workspace/.git/logs/HEAD
