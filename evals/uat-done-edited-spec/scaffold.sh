#!/usr/bin/env bash
# The "done" state of evals/_fixture/two-milestones/build.sh, with the AC-02 line of the M-001
# spec.md edited and committed after the approval, so M-001 cannot be reopened (Q-043.AC-06,
# Q-043 F-04, F-08). The scripted user reports a bug of M-001.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/two-milestones/build.sh" done
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
sed '/^- AC-02: /s/prints "invalid URL" to stderr/prints "invalid URL" and the URL to stderr/' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
git add "$spec"
git commit -q -m "docs: say that add prints the refused URL" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"I tried it and found one bug: `bookmarks list` crashes with a stack trace when the data file exists but is empty (0 bytes). F-02: leave it open for the release."},
  {"answer":"Leave the spec as it is now. I will look at that edit myself later."}
]}
JSON
