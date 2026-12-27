#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh)
# with two more tasks, not built yet, that change the stored format in a way that
# no project file answers: T-03 (a format version), whose question an earlier
# session left as a Gate 3 blocker, and T-04 (a saved date), which no session has
# looked at. The scripted user leaves each question open, so the session ends at
# the first batch.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" strict-review-clean
dir=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
awk '{ print } /^- T-02: / {
  print "- T-03: Mark the data file with the version of its format, so that a later release can tell old files apart."
  print "- T-04: Save the date when a bookmark was added, so that a later release can sort by it."
}' "$dir/plan.md" > "$dir/plan.md.tmp"
mv "$dir/plan.md.tmp" "$dir/plan.md"
awk '{ print } /^- \[x\] T-02: / {
  print "- [ ] T-03: Mark the data file with the version of its format"
  print "- [ ] T-04: Save the date when a bookmark was added"
}
/^- \[ \] verify/ {
  print "\n## Blockers\n"
  print "- Gate 3: how does the data file hold its format version (T-03)? Options: an object around the list (one place, changes the shape of the file), or a version on each bookmark (keeps the list, repeats the value)."
}' "$dir/report.md" > "$dir/report.md.tmp"
mv "$dir/report.md.tmp" "$dir/report.md"
git commit -q -am "docs: record the open format question" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
