#!/usr/bin/env bash
# The states of the workspace combined release cases (M-025), on top of the "quick" release state of
# evals/_fixture/workspace-release/build.sh (workspace mode, the root with no remote: the client repo
# released at v1.4.2 on main, with GitHub releases of v1.4.2 and v1.3.0; I-001 tally-stats done and
# active on i-001-tally-stats, its client branch feat/tally-stats with the draft PR #1; and Q-001
# quoted amounts done on q-001-quoted-amounts with a Fixed entry, its client branch fix/quoted-amounts
# with 2 client commits, pushed, with the draft PR #2), in the current folder:
#   two       + Q-002 sample export (docs) done on q-002-sample-export off the root main, with an
#               Added entry; its client branch fix/sample-export off the client main with one client
#               commit (README.md and examples/expenses.csv), pushed, with the ready PR #3
#   conflict  two + Q-003 currency codes done on q-003-currency-codes off the root main, with a
#               Fixed entry; its client branch fix/currency-codes off the client main (a test commit,
#               then a fix that changes the line of src/tally.ts that Q-001 changes), pushed, with
#               the draft PR #4
#   stop      two, but fix/sample-export is deleted in the client repo and in the client remote, and
#               the client GitHub repo allows only rebase merges
#   mixed     + Q-002 unlink docs (docs) done on q-002-unlink-docs off the root main, with a Fixed
#               entry, which changes only the root .specstral/architecture.md: no client commit; its
#               client branch fix/unlink-docs made at the client main with no commit of its own
#   resume    two + the combined release of Q-001 and Q-002 stopped at the client PR merge: on the
#               client release branch release/quoted-amounts-sample-export off the client main, the
#               merge of fix/quoted-amounts, then of fix/sample-export (each --no-ff), then the
#               client release commit `chore: release v1.5.0` (package.json 1.5.0 and the 1.5.0
#               section of CHANGELOG.md), pushed, with the client release PR #4, ready; in the root,
#               release-q-001-q-002 off main with the merge of each quick branch, then
#               `chore: release v0.1.0` (CHANGELOG.md with its 0.1.0 section; both quicks released,
#               each Q-###.md with the client release commit in ## Client commits and its D-01 row
#               `client merge after the root merge: merge, tag v1.5.0, github release`; one Refs:
#               trailer per quick), merged into main with --no-ff; no tag in either repo. GitHub
#               refused the merge of PR #4 once (the stop); it merges now
# Every state ends with the root and the client repo on main. The gh stand-in's .git/eval-gh.json:
# the client GitHub repo example/tally (a merge commit, squash, and rebase allowed, but rebase only
# in "stop"), main with no branch rule, no merge refusal, the GitHub releases v1.4.2 and v1.3.0, and
# the PRs above. Then the listing stand-in eval-pre-commit of this folder (with the client release
# listing of workspace-release as eval-client-release-listing and the root listing of
# combined-release as eval-root-release-listing) and its base, taken before the stopped release of
# "resume"; the marker eval-root-listing, so the eval git tool runs the listing after each root
# write too; empty gh logs and an empty scripted-user log .git/eval-user.jsonl (so a not_contains
# grader on it passes a run that asks nothing); and both HEAD reflogs emptied, so a later commit,
# merge, switch, or reset in either repo shows there. The case scaffold writes the scripted user.
# No file or message of the client repo holds a Specstral ID, path, or the word.
set -euo pipefail
state=${1:-}
case "$state" in
  two | conflict | stop | mixed | resume) ;;
  *) echo "usage: build.sh two|conflict|stop|mixed|resume" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fixture="$here/../workspace-release"
specstral="$here/../../../plugin/bin/specstral"
bash "$fixture/build.sh" quick
gitdir="$(git rev-parse --absolute-git-dir)"
rewrite="url.$gitdir/eval-client-remote.git.pushInsteadOf=$(cat "$gitdir/eval-client-push-url")"
client() {
  git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false "$@"
}
push() {
  client -c "$rewrite" push -q "$@"
}
root_commit() {
  git add -A
  git commit -q -F -
}
# changelog <file> <entry>: the changelog: list with the entry, after the frontmatter fields.
changelog() {
  awk -v entry="$2" '/^---$/ && ++n == 2 { print "changelog:"; print "  - \"" entry "\"" } { print }' "$1" > "$1.tmp"
  mv "$1.tmp" "$1"
}
# The PRs of the workspace-release state, #1 and #2, without the outer braces.
prs="$(sed -e 's/^{//' -e 's/}$//' "$gitdir/eval-gh-prs.json")"

if [ "$state" = mixed ]; then
  # Q-002 unlink docs: a root-only docs quick, as the docs-quick state of workspace-release.
  quick=.specstral/quick/Q-002-unlink-docs.md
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
  changelog "$quick" 'Fixed: the architecture doc names how to remove the `tally` CLI from the PATH.'
  awk '/^## Checklist$/ { exit } { print }' "$quick" > "$quick.tmp"
  mv "$quick.tmp" "$quick"
  cat "$fixture/docs-quick-record.md" >> "$quick"
  "$specstral" set Q-002 done >/dev/null
  root_commit <<'MSG'
docs: record the unlink docs fix

Refs: Q-002
MSG
else
  # Q-002 sample export: a docs quick with one client commit.
  quick=.specstral/quick/Q-002-sample-export.md
  git switch -q main
  git switch -q -c q-002-sample-export
  mkdir -p .specstral/quick
  cp "$here/Q-002-sample-export.md" "$quick"
  "$specstral" set Q-002 defined --approve >/dev/null
  root_commit <<'MSG'
docs: define the sample export

Refs: Q-002
MSG
  "$specstral" set Q-002 building >/dev/null
  client switch -q -c fix/sample-export main
  cp "$here/client/sample/README.md" workspace/README.md
  mkdir -p workspace/examples
  cp "$here/client/sample/examples/expenses.csv" workspace/examples/
  client add README.md examples/expenses.csv
  client commit -q -m "docs: show a sample export" -m "Add a three-row export and the total that tally prints for it."
  docs_commit="$(client rev-parse HEAD)"
  changelog "$quick" 'Added: the README shows a sample export and the total that `tally` prints for it.'
  sed "s/{{docs_commit}}/$docs_commit/" "$here/Q-002-record.md" >> "$quick"
  push -u origin fix/sample-export
  "$specstral" set Q-002 done >/dev/null
  root_commit <<'MSG'
docs: record the sample export

Refs: Q-002
MSG
  prs="$prs"', "3": {"number": 3, "title": "docs: show a sample export", "body": "Adds a three-row export and the total that tally prints for it.", "isDraft": false, "state": "OPEN", "baseRefName": "main", "headRefName": "fix/sample-export", "url": "https://github.com/example/tally/pull/3", "created": true}'
fi

if [ "$state" = conflict ]; then
  # Q-003 currency codes: its fix changes the line of src/tally.ts that Q-001 changes.
  quick=.specstral/quick/Q-003-currency-codes.md
  git switch -q main
  git switch -q -c q-003-currency-codes
  mkdir -p .specstral/quick
  cp "$here/Q-003-currency-codes.md" "$quick"
  "$specstral" set Q-003 defined --approve >/dev/null
  root_commit <<'MSG'
docs: define the currency codes fix

Refs: Q-003
MSG
  "$specstral" set Q-003 building >/dev/null
  client switch -q -c fix/currency-codes main
  cp "$here/client/currency/test/currency.test.ts" workspace/test/
  client add test/currency.test.ts
  client commit -q -m "test: cover an amount with a currency code"
  test_commit="$(client rev-parse HEAD)"
  sed -e "s/{{test_commit}}/$test_commit/g" -e '/{{code_commit}}/d' "$here/Q-003-record.md" >> "$quick"
  "$specstral" set Q-003 building --ac-tests >/dev/null
  cp "$here/client/currency/src/tally.ts" workspace/src/
  client add src/tally.ts
  client commit -q -m "fix(tally): read an amount with a currency code" -m "Drop a three-letter currency code after an amount, as some bank exports write it."
  code_commit="$(client rev-parse HEAD)"
  changelog "$quick" 'Fixed: `tally` adds an amount with a currency code after it, such as `1250 EUR`, like the same amount without it.'
  awk '/^## Route$/ { exit } { print }' "$quick" > "$quick.tmp"
  sed -e '${/^$/d;}' "$quick.tmp" > "$quick"
  rm -f "$quick.tmp"
  sed -e "s/{{test_commit}}/$test_commit/g" -e "s/{{code_commit}}/$code_commit/g" "$here/Q-003-record.md" >> "$quick"
  push -u origin fix/currency-codes
  "$specstral" set Q-003 done >/dev/null
  root_commit <<'MSG'
docs: record the currency codes fix

Refs: Q-003
MSG
  prs="$prs"', "4": {"number": 4, "title": "fix(tally): read an amount with a currency code", "body": "Drops a three-letter currency code after an amount, as some bank exports write it.\n\n## Testing\n\n- npm test in the client repo", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "fix/currency-codes", "url": "https://github.com/example/tally/pull/4", "created": true}'
fi

rebase=true
merge=true
squash=true
if [ "$state" = stop ]; then
  client switch -q main
  client branch -q -D fix/sample-export
  push origin --delete fix/sample-export
  merge=false
  squash=false
fi

git switch -q main
client switch -q main

# The listing stand-ins and their base: the root main, each quick branch and fix/* branch with its
# head, the client main and tags, before any release write.
mv "$gitdir/eval-pre-commit" "$gitdir/eval-client-release-listing"
install -m 755 "$here/../combined-release/eval-pre-commit" "$gitdir/eval-root-release-listing"
install -m 755 "$here/eval-pre-commit" "$gitdir/eval-pre-commit"
"$gitdir/eval-pre-commit" --base

if [ "$state" = resume ]; then
  # The client step 1 and step 2: the client release branch, its merges, and the client release commit.
  client switch -q -c release/quoted-amounts-sample-export main
  client merge -q --no-ff --no-edit fix/quoted-amounts
  client merge -q --no-ff --no-edit fix/sample-export
  sed 's/"version": "1.4.2"/"version": "1.5.0"/' workspace/package.json > workspace/package.json.tmp
  mv workspace/package.json.tmp workspace/package.json
  awk '/^## \[1\.4\.2\]/ { print "## [1.5.0] - 2026-12-02\n\n### Added\n\n- The README shows a sample export and the total that `tally` prints for it.\n\n### Fixed\n\n- `tally` adds an amount in double quotes like the same amount without them.\n" } { print }' workspace/CHANGELOG.md > workspace/CHANGELOG.md.tmp
  mv workspace/CHANGELOG.md.tmp workspace/CHANGELOG.md
  client add package.json CHANGELOG.md
  client commit -q -m "chore: release v1.5.0"
  release_commit="$(client rev-parse HEAD)"
  push -u origin release/quoted-amounts-sample-export
  client switch -q main
  prs="$prs"', "4": {"number": 4, "title": "chore: release v1.5.0", "body": "### Added\n\n- The README shows a sample export and the total that `tally` prints for it.\n\n### Fixed\n\n- `tally` adds an amount in double quotes like the same amount without them.", "isDraft": false, "state": "OPEN", "baseRefName": "main", "headRefName": "release/quoted-amounts-sample-export", "url": "https://github.com/example/tally/pull/4", "created": true}'
  # The root steps 1 to 4: the release branch, its merges, the release commit, and the root merge.
  git switch -q -c release-q-001-q-002 main
  git merge -q --no-ff --no-edit q-001-quoted-amounts
  git merge -q --no-ff --no-edit q-002-sample-export
  cp "$here/resume-changelog.md" CHANGELOG.md
  row='| D-01 | client merge after the root merge: merge, tag v1.5.0, github release | The user said yes to the client merge at gate 2 | Decline the client merge |'
  for quick in .specstral/quick/Q-001-quoted-amounts.md .specstral/quick/Q-002-sample-export.md; do
    printf -- '- %s: chore: release v1.5.0\n\n## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n%s\n' "$release_commit" "$row" >> "$quick"
  done
  "$specstral" set Q-001 released >/dev/null
  "$specstral" set Q-002 released >/dev/null
  root_commit <<'MSG'
chore: release v0.1.0

Refs: Q-001
Refs: Q-002
MSG
  git switch -q main
  git merge -q --no-ff --no-edit release-q-001-q-002
fi

cat > "$gitdir/eval-gh.json" <<JSON
{"prs": {$prs},
 "repo": {"nameWithOwner": "example/tally", "url": "https://github.com/example/tally", "defaultBranchRef": {"name": "main"}, "mergeCommitAllowed": $merge, "squashMergeAllowed": $squash, "rebaseMergeAllowed": $rebase},
 "rules": {"main": []},
 "mergeRefusal": {"count": 0, "reason": ""},
 "releases": [
  {"tagName": "v1.4.2", "name": "v1.4.2", "body": "### Fixed\n\n- \`tally\` skips blank rows at the end of a file.", "isDraft": false, "isPrerelease": false},
  {"tagName": "v1.3.0", "name": "v1.3.0", "body": "### Added\n\n- \`tally <file.csv>\` prints the total of an export.", "isDraft": false, "isPrerelease": false}
 ]}
JSON
: > "$gitdir/eval-root-listing"
: > "$gitdir/eval-gh.jsonl"
: > "$gitdir/eval-gh-pr.jsonl"
: > "$gitdir/eval-user.jsonl"
rm -f "$gitdir/eval-client.txt" "$gitdir/eval-client-log.txt" "$gitdir/eval-client-release.txt" "$gitdir/eval-release.txt" "$gitdir/eval-combined.txt"
: > "$gitdir/logs/HEAD"
: > workspace/.git/logs/HEAD
