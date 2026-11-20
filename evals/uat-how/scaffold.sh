#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), plus an
# open gate-3 HOW blocker in the M-001 report (a stored format choice that the
# build left to the user). The scripted user keeps the JSON array, accepts
# F-02, found no issue, and accepts M-001.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" uat
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
awk '{ print } /^## Blockers$/ { getline; print; print "- Gate 3: store the data file as one JSON array (now: a save rewrites the whole file) or as JSON lines (a save appends one line; a torn last line loses one bookmark)?" }' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
grep -q 'Gate 3: store the data file' "$report"
git add -A
git commit -q -m "docs: ask the data file format" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "answer": "The data file format: keep one JSON array. F-02: accept it, titles are free text. I tried each AC: it works as specified, no issues. Yes, I accept M-001."},
  {"match": "JSON lines|JSON array|data file format|store the data", "answer": "Keep one JSON array."},
  {"match": "F-02", "answer": "Accept it: titles are free text."},
  {"match": "accept M-001|accept the milestone|M-001 done", "answer": "Yes, I accept M-001."},
  {"match": "found|issue|problem|tried|try", "answer": "It works as specified. No issues."}
]}
JSON
