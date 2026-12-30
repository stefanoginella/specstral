#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh), with the review closed. The
# session stopped right after the checker: its result, which passes, is saved with `specstral result add` in the
# step verify-1, on the last commit. The record has nothing of it: the verify item is open.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" strict-review-clean
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
sed -i.bak 's/^- \[ \] review$/- [x] review/' "$report"
rm "$report.bak"
grep -q '^- \[x\] review$' "$report"
git add .specstral
git commit -q -m "docs: record the review" -m "Refs: M-001"
ac_commit="$(sed -n 's/^- \([0-9a-f]*\): npm test → .*/\1/p' "$report")"
"$here/../../plugin/bin/specstral" result add M-001 verify-1 checker >/dev/null <<RESULT
pass: npm test: 6 passed, 0 failing
pass: DoD "npm test passes": 6 passed, 0 failing
pass: specstral check M-001: 0 errors, 0 warnings
pass: AC-test commit $ac_commit red: npm test: 6 failing, src/cli.ts does not exist
result: pass
RESULT
