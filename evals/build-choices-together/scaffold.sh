#!/usr/bin/env bash
# The sample project in the "defined-strict" state (evals/_fixture/sample.sh),
# with its first code (evals/_fixture/url-check), and with two changes of the stored format that no project file answers: AC-04 (the
# date a bookmark was added), and task T-03 (a format version), which no AC
# shows; approved again. The scripted user leaves each question open, so the
# session ends at the first batch.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined-strict
bash "$here/../_fixture/url-check/install.sh"
dir=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
awk '{ print } /^- AC-03: / { print "- AC-04: `bookmarks add` saves the date and time when the bookmark was added, and `bookmarks list` prints that date after each title, when the user lists saved bookmarks." }' "$dir/spec.md" > "$dir/spec.md.tmp"
mv "$dir/spec.md.tmp" "$dir/spec.md"
awk '{ print }
  /^- T-02: / { print "- T-03: Mark the data file with the version of its format, so that a later release can tell old files apart." }
  /^- AC-03: / { print "- AC-04: Cases: add a bookmark, then list prints its date after the title. Edge: a bookmark without a title. Risk: none." }' "$dir/plan.md" > "$dir/plan.md.tmp"
mv "$dir/plan.md.tmp" "$dir/plan.md"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the added date to M-001" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
