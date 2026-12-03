#!/usr/bin/env bash
# The sample project in the "built" state (evals/_fixture/sample.sh), with 12 more Added entries
# in the changelog list of M-001 (14 in all): five related `list` options, and one entry of more
# than 30 words (Q-016.AC-02).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" built
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
awk -v extra="$(dirname "$0")/changelog-entries.txt" '
  /^---$/ && ++n == 2 { while ((getline line < extra) > 0) print line }
  { print }
' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
git add "$report"
git commit -q -F - <<'MSG'
docs: record the other add and list entries

Refs: M-001
MSG
