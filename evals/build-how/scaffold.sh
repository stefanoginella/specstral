#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh), with a
# 4th AC that changes the stored format (the date a bookmark was added), which
# the spec, the decisions, and architecture.md do not answer; approved again.
# The scripted user takes the first option of each question.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
awk '{ print } /^- AC-03: / { print "- AC-04: `bookmarks add` saves the date and time when the bookmark was added, and `bookmarks list` prints that date after each title, when the user lists saved bookmarks." }' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the added date to M-001" -m "Refs: M-001"
printf '{"answers": []}\n' > .git/eval-user.json
