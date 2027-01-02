#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh), built to the end: every
# item is closed and no blocker is open, so uat is next. `bookmarks list` fails when the data file starts with
# a byte order mark: the one bug that the scripted user reports.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" strict-review-clean
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
awk '
  /^id: M-001$/ {
    print
    print "changelog:"
    print "  - \"Added: `bookmarks add <url> [title]` saves a link.\""
    print "  - \"Added: `bookmarks list` prints the saved links, newest first.\""
    next
  }
  /^- \[ \] review$/ { print "- [x] review"; next }
  /^- \[ \] verify$/ { print "- [x] verify: `npm test` 6 passed; `specstral check M-001` 0 errors; the AC-test commit is red"; next }
  { print }
' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
grep -q '^- \[x\] verify' "$report"
git add .specstral
git commit -q -m "docs: record the review and the checks" -m "Refs: M-001"
