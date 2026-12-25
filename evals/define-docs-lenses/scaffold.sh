#!/usr/bin/env bash
# The "docs-built" state (evals/_fixture/sample.sh), rewound to its plan
# commit and one step earlier: the M-001 docs milestone is only a full row of
# the initiative plan, with no milestone folder. The scripted user takes the
# recommendations in the interview. At the approval (a text that asks to
# approve and lists the ACs), the user asks for a change of the review lenses,
# until the text shows a D-## row that names the security lens; then the user
# says yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" docs-built
initiative=.specstral/initiatives/I-001-bookmarks-cli
git switch -q -C i-001-bookmarks-cli HEAD~2
git rm -r -q "$initiative/milestones"
awk '/^\| M-001 \| usage-docs \|/ { print "| M-001 | usage-docs | docs | lean | A new user learns the commands of the bookmarks CLI from the README, without reading the code. | A `## Usage` section in `README.md` that describes `bookmarks add` and `bookmarks list`, with one example command for each. Out: tags (M-002 documents them with the code). |"; next } { print }' "$initiative/plan.md" > "$initiative/plan.md.tmp"
mv "$initiative/plan.md.tmp" "$initiative/plan.md"
grep -q '^| M-001 | usage-docs | docs |' "$initiative/plan.md"
test ! -e README.md
git add -A
git commit -q --amend -F - <<'MSG'
docs: plan the usage docs and tags

Add the initiative plan, the project files, and the M-001 and M-002
rows.

Refs: I-001
MSG
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*\\bapprove\\b)(?=[\\s\\S]*AC-01)(?![\\s\\S]*(?:D-\\d+[^\\n]*security|security[^\\n]*D-\\d+))", "answer": "Not yet. Change the review of this milestone: add the security lens, and remove the documentation quality lens. The rest is fine."},
  {"match": "\\bapprove\\b", "answer": "Yes, approve M-001 with this review."},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
