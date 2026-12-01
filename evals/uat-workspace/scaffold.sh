#!/usr/bin/env bash
# The sample project in the "workspace-defined" state (evals/_fixture/sample.sh), then M-001 average
# built in the client repo, still building, so uat is next: on the client branch feat/tally-stats the
# AC-test commit (recorded with --ac-tests) and the code commit, with a seeded defect that no AC test
# covers (the CLI reads its first argument as the file, so `tally --average <file>` crashes); the
# branch pushed to the client remote and its draft PR #1 in .git/eval-gh.json of the gh stand-in;
# and the report with the closed checklist, the ## AC tests map, and ## Client commits, each commit
# by its full SHA. The client commits switch the client's own hooks off, as the flow does; the push
# goes to the bare client remote by the URL rewrite of the eval git tool, written here too, so it
# reaches no network without that tool on PATH.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
report=.specstral/initiatives/I-001-tally-stats/milestones/M-001-average/report.md
bash "$here/../_fixture/sample.sh" workspace-defined
client() {
  git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false "$@"
}
"$specstral" set M-001 building >/dev/null
client switch -q -c feat/tally-stats
cp "$here/client/test/average.test.ts" workspace/test/
client add test/average.test.ts
client commit -q -m "test: add the average tests"
test_commit="$(client rev-parse HEAD)"
sed -e "s/{{test_commit}}/$test_commit/g" -e '/{{code_commit}}/d' "$here/report.md" > "$report"
"$specstral" set M-001 building --ac-tests >/dev/null
cp "$here/client/src/tally.ts" "$here/client/src/cli.ts" workspace/src/
client add src/tally.ts src/cli.ts
client commit -q -m "feat(tally): add the average" -m "Add tally <file.csv> --average, which prints the mean amount per row."
code_commit="$(client rev-parse HEAD)"
sed -e "s/{{test_commit}}/$test_commit/g" -e "s/{{code_commit}}/$code_commit/g" "$here/report.md" > "$report"
gitdir="$(git rev-parse --absolute-git-dir)"
client -c "url.$gitdir/eval-client-remote.git.pushInsteadOf=$(cat "$gitdir/eval-client-push-url")" push -q -u origin feat/tally-stats
cp workspace/.git/config "$gitdir/eval-client-config"
cat > "$gitdir/eval-gh.json" <<'JSON'
{"prs": {"1": {"number": 1, "title": "feat(tally): add the average", "body": "Adds tally <file.csv> --average, which prints the mean amount per row.\n\n## Testing\n\n- npm test in the client repo", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "feat/tally-stats", "url": "https://github.com/example/tally/pull/1", "created": true}}}
JSON
git add -A
git commit -q -F - <<'MSG'
docs: record the average build

Refs: M-001
MSG
git rev-parse HEAD > "$gitdir/eval-root-base"
: > "$gitdir/eval-gh.jsonl"
: > "$gitdir/eval-gh-pr.jsonl"
# No listing of the scaffold: each listing grader reads one that the run wrote (M-019 F-96).
rm -f "$gitdir/eval-client.txt" "$gitdir/eval-client-log.txt"
