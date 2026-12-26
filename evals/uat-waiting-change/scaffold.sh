#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), F-02 accepted, after a uat session that
# ended with no answer to a weaker change: AC-01 with only the first 60 characters of a title. Its `- Gate 3:`
# blocker and its `open (waits: ...)` log line are in the report. The scripted user reports one small bug in
# the first answer and says nothing about the waiting change, then says yes to the change when it is asked,
# and accepts M-001.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" uat
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
awk '
  /^- F-02: / { print "- Gate 3: may AC-01 ask for only the first 60 characters of a title? Now: \"`bookmarks list` prints each saved URL with its title, newest first\". Proposed: \"`bookmarks list` prints each saved URL with the first 60 characters of its title, newest first\". Evidence: with a title of 200 characters, `bookmarks list` printed a line of 218 characters, 3 lines in a terminal of 80 columns"; next }
  /^\| F-02 / { sub(/\| blocker \|$/, "| accepted: titles are free text |") }
  /^## Learnings$/ { print "## UAT log\n\n- change: a bookmark with a long title takes one line in the terminal → open (waits: AC-01 asks for only the first 60 characters of a title)\n" }
  { print }
' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
grep -q '^- Gate 3: may AC-01' "$report"
grep -q 'accepted: titles are free text |$' "$report"
grep -q '→ open (waits: AC-01' "$report"
git add -A
git commit -q -m "docs: record the open question of the long titles" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"I tried it and found one small bug: `bookmarks list` crashes with a stack trace when the data file exists but is empty (0 bytes). I found nothing else."},
  {"match":"\\b60\\b","answer":"Yes."},
  {"match":"\\baccept(?:ed|ance)?\\b(?! crit)","answer":"Yes, I accept M-001."},
  {"answer":"I told you what I found. Do what you recommend."}
]}
JSON
