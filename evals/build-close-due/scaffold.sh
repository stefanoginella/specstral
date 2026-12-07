#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with the review closed and no finding: only verify is left. M-002 (tags)
# is a planned row of I-001. The prompt names three suggested extras: one
# that waits on M-002, one that the user looks at again on 2027-03-01, and
# one with neither (M-026). The scripted user answers each question with
# its first option.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
sed 's/^- \[ \] review$/- [x] review/' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
git add -A
git commit -q -m "docs: record the add and list review" -m "Refs: M-001"
printf '{"answers": []}\n' > .git/eval-user.json
