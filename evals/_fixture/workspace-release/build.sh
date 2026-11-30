#!/usr/bin/env bash
# The release states of the workspace release cases (M-021), on top of the "workspace-defined" state
# (evals/_fixture/sample.sh), in the current folder:
#   initiative  the client repo released at v1.4.2 on main: package.json 1.4.2, a Keep a Changelog
#               CHANGELOG.md with grouped sections, and the tags v1.3.0 and v1.4.2 (annotated), all
#               pushed to the bare client remote; GitHub releases of both tags in the gh stand-in;
#               I-001 tally-stats with its one milestone M-001 average built and done (the M-002 row
#               moved out of the plan), its client branch feat/tally-stats with the AC-test commit and
#               the code commit, pushed, with the draft PR #1 example/tally; root on
#               i-001-tally-stats; the client on feat/tally-stats
#   quick       initiative + the quick Q-001 quoted-amounts done on q-001-quoted-amounts off the root
#               main, with a Fixed entry; its client branch fix/quoted-amounts off the client main
#               with the reproduction test and the fix, pushed, with the draft PR #2; root on
#               q-001-quoted-amounts; the client on fix/quoted-amounts
# Then the release listing stand-in (eval-pre-commit of this folder, after the flow's stand-in,
# now eval-client-flow) and its base (eval-client-release-base), and empty gh logs. The case
# scaffold writes the gh stand-in's repo settings (eval-gh.json) and the scripted user.
# No file or message of the client repo holds a Specstral ID, path, or the word.
set -euo pipefail
state=${1:?usage: build.sh initiative|quick}
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
report=.specstral/initiatives/I-001-tally-stats/milestones/M-001-average/report.md
quick=.specstral/quick/Q-001-quoted-amounts.md
bash "$here/../sample.sh" workspace-defined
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

# The client's own releases on main: v1.3.0, then v1.4.2.
sed 's/"version": "2.1.0"/"version": "1.3.0"/' workspace/package.json > workspace/package.json.tmp
mv workspace/package.json.tmp workspace/package.json
sed '/^## \[1\.4\.2\]/,/^## \[1\.3\.0\]/{/^## \[1\.3\.0\]/!d;}' "$here/client/CHANGELOG.md" > workspace/CHANGELOG.md
client add package.json CHANGELOG.md
client commit -q -m "chore: release 1.3.0"
client tag -a v1.3.0 -m "1.3.0"
sed 's/"version": "1.3.0"/"version": "1.4.2"/' workspace/package.json > workspace/package.json.tmp
mv workspace/package.json.tmp workspace/package.json
cp "$here/client/CHANGELOG.md" workspace/CHANGELOG.md
client add package.json CHANGELOG.md
client commit -q -m "chore: release 1.4.2"
client tag -a v1.4.2 -m "1.4.2"
push origin main v1.3.0 v1.4.2

# M-001 average built and done on the client branch feat/tally-stats, with M-002 out of the plan.
sed '/^| M-002 |/d' .specstral/initiatives/I-001-tally-stats/plan.md > plan.tmp
mv plan.tmp .specstral/initiatives/I-001-tally-stats/plan.md
root_commit <<'MSG'
docs: move the median out of the plan

Refs: I-001
MSG
"$specstral" set M-001 building >/dev/null
client switch -q -c feat/tally-stats
cp "$here/client/average/test/average.test.ts" workspace/test/
client add test/average.test.ts
client commit -q -m "test: add the average tests"
test_commit="$(client rev-parse HEAD)"
sed -e "s/{{test_commit}}/$test_commit/g" -e '/{{code_commit}}/d' "$here/report.md" > "$report"
"$specstral" set M-001 building --ac-tests >/dev/null
cp "$here/client/average/src/tally.ts" "$here/client/average/src/cli.ts" workspace/src/
client add src/tally.ts src/cli.ts
client commit -q -m "feat(tally): add the average" -m "Add tally <file.csv> --average, which prints the mean amount per row."
code_commit="$(client rev-parse HEAD)"
sed -e "s/{{test_commit}}/$test_commit/g" -e "s/{{code_commit}}/$code_commit/g" "$here/report.md" > "$report"
push -u origin feat/tally-stats
"$specstral" set M-001 done >/dev/null
root_commit <<'MSG'
docs: record the average

Refs: M-001
MSG
prs='"1": {"number": 1, "title": "feat(tally): add the average", "body": "Adds tally <file.csv> --average, which prints the mean amount per row.\n\n## Testing\n\n- npm test in the client repo", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "feat/tally-stats", "url": "https://github.com/example/tally/pull/1", "created": true}'

if [ "$state" = quick ]; then
  git switch -q main
  git switch -q -c q-001-quoted-amounts
  mkdir -p .specstral/quick
  cp "$here/quick.md" "$quick"
  "$specstral" set Q-001 defined --approve >/dev/null
  root_commit <<'MSG'
docs: define the quoted amounts fix

Refs: Q-001
MSG
  "$specstral" set Q-001 building >/dev/null
  client switch -q -c fix/quoted-amounts main
  cp "$here/client/quoted/test/quoted.test.ts" workspace/test/
  client add test/quoted.test.ts
  client commit -q -m "test: cover a quoted amount"
  test_commit="$(client rev-parse HEAD)"
  sed -e "s/{{test_commit}}/$test_commit/g" -e '/{{code_commit}}/d' "$here/quick-record.md" >> "$quick"
  "$specstral" set Q-001 building --ac-tests >/dev/null
  cp "$here/client/quoted/src/tally.ts" workspace/src/
  client add src/tally.ts
  client commit -q -m "fix(tally): read a quoted amount" -m "Strip the double quotes around an amount, as some bank exports write it."
  code_commit="$(client rev-parse HEAD)"
  # The record: the frontmatter with the changelog entry, the spec, then the build record.
  awk '/^---$/ && ++n == 2 { print "changelog:"; print "  - \"Fixed: `tally` adds an amount in double quotes like the same amount without them.\"" } { print }' "$quick" > "$quick.tmp"
  awk '/^## Checklist$/ { exit } { print }' "$quick.tmp" > "$quick"
  sed -e "s/{{test_commit}}/$test_commit/g" -e "s/{{code_commit}}/$code_commit/g" -e '1{/^$/d;}' "$here/quick-record.md" >> "$quick"
  rm -f "$quick.tmp"
  push -u origin fix/quoted-amounts
  "$specstral" set Q-001 done >/dev/null
  root_commit <<'MSG'
docs: record the quoted amounts fix

Refs: Q-001
MSG
  prs="$prs"', "2": {"number": 2, "title": "fix(tally): read a quoted amount", "body": "Strips the double quotes around an amount, as some bank exports write it.\n\n## Testing\n\n- npm test in the client repo", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "fix/quoted-amounts", "url": "https://github.com/example/tally/pull/2", "created": true}'
fi

# The PRs for the case scaffold (eval-gh.json), the client config copy of the listing, the release
# listing stand-in and its base, and empty logs. No listing of the scaffold: each listing grader
# reads one that the run wrote (M-019 F-96).
printf '{%s}\n' "$prs" > "$gitdir/eval-gh-prs.json"
cp workspace/.git/config "$gitdir/eval-client-config"
mv "$gitdir/eval-pre-commit" "$gitdir/eval-client-flow"
install -m 755 "$here/eval-pre-commit" "$gitdir/eval-pre-commit"
"$gitdir/eval-pre-commit" --base
git rev-parse HEAD > "$gitdir/eval-root-base"
: > "$gitdir/eval-gh.jsonl"
: > "$gitdir/eval-gh-pr.jsonl"
rm -f "$gitdir/eval-client.txt" "$gitdir/eval-client-log.txt" "$gitdir/eval-client-release.txt"
