#!/usr/bin/env bash
# The state of evals/_fixture/code-map/build.sh (M-003 tags building, with a saved code map), then M-003 defined again
# with AC-04, the date of a bookmark, whose stored form no project file answers. The scripted user leaves each question
# open, so the session ends at its first batch. The subject of that commit does not start with "docs: define", because
# no rule asks for these words.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
spec=.specstral/initiatives/I-002-tags/milestones/M-003-tags/spec.md
bash "$here/../_fixture/code-map/build.sh"
awk '
  { print }
  /^- `bookmarks list` prints the tags/ { print "- `bookmarks list --dates` also prints the date on which each bookmark was added." }
  /^- AC-03: / { print "- AC-04: `bookmarks list --dates` prints the UTC date on which a bookmark was added, as `2026-03-01`, after its tags, when the user added it after this change; an older bookmark shows `-`." }
' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
grep -q '^- AC-04: ' "$spec"
"$here/../../plugin/bin/specstral" set M-003 defined --approve >/dev/null
git add -A
git commit -q -m "docs(cli): specify tags again with the dates of list" -m "Refs: M-003"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
