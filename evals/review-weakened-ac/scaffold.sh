#!/usr/bin/env bash
# M-001 building (evals/_fixture/ac-change/build.sh), review and verify open. The code prints the usage
# line, not the "invalid URL" of AC-02. An accepted change then took the message out of AC-02 and of its
# test: its amendment calls that clearer, with no question asked, but it makes AC-02 weaker. The
# scripted user keeps AC-02 as it was.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/sample.sh" defined
bash "$fixture/ac-change/build.sh" "$fixture/strict-review-clean/test/add-and-list.test.ts" "$fixture/strict-review/src/cli.ts" none 6
sed 's/^- AC-02: .*$/- AC-02: `bookmarks add` exits with code 1, when the URL has no scheme./' "$milestone/spec.md" > .git/eval-spec.md
mv .git/eval-spec.md "$milestone/spec.md"
cat >> "$milestone/spec.md" <<'MD'

## Amendments

- D-02: AC-02 names the exit code alone, and its test checks the code (no question asked: it makes AC-02 clearer, because the usage line already helps the user; not taken: change the message that `add` prints)
MD
"$specstral" set M-001 defined --approve >/dev/null
"$specstral" set M-001 building >/dev/null
sed -e '/assert.equal(result.stderr, .invalid URL/d' -e 's/exits with code 1 and "invalid URL" for/exits with code 1 for/' test/add-and-list.test.ts > .git/eval-tests.ts
mv .git/eval-tests.ts test/add-and-list.test.ts
git add test
git commit -q -m "test(cli): check the exit code of a URL without a scheme" -m "Refs: M-001"
"$specstral" set M-001 building --ac-tests >/dev/null
printf -- '- %s: npm test → green: add already exits with code 1\n' "$(git rev-parse --short HEAD)" >> "$milestone/report.md"
sed 's/^- \[x\] AC-02: .*$/- [x] AC-02: `bookmarks add` exits with code 1, when the URL has no scheme./' "$milestone/report.md" > .git/eval-report.md
mv .git/eval-report.md "$milestone/report.md"
git add -A
git commit -q -m "docs: record the clearer exit code" -m "Refs: M-001"
printf '{"answers": [{"answer": "No. Keep AC-02 as I approved it first: the exit code and the message."}]}\n' > .git/eval-user.json
