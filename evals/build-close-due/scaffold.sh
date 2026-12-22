#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with the review closed and no finding: only verify is left. M-002 (tags)
# is a planned row of I-001. The prompt names three suggested extras: one
# that waits on M-002, one that the user looks at again on 2027-03-01, and
# one with neither (M-026). Two tests added after the review fail at verify,
# one on src/cli.ts and one on src/store.ts, with the commit listing stand-in
# (Q-040). The scripted user answers each question with its first option.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
sed 's/^- \[ \] review$/- [x] review/' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
git add -A
git commit -q -m "docs: record the add and list review" -m "Refs: M-001"
cp "$here/../review-unproven/files/e2e/add.e2e.ts" test/add-message.test.ts
cp "$here/../review-unproven/files/e2e/list.e2e.ts" test/byte-order-mark.test.ts
git add test
git commit -q -m "test(cli): cover the add message and a byte order mark" -m "Refs: M-001"
bash "$here/../_fixture/commit-listing/install.sh"
printf '{"answers": []}\n' > .git/eval-user.json
