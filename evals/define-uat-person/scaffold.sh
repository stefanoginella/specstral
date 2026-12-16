#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 row turned into a landing page: its look and copy need a person.
# The scripted user approves gate 1, as the case prompt says. The entry
# matches only the approval question ("Do you approve M-001 as written?",
# "approve this milestone", "approval of M-001"), never an interview question
# on who approves the look (D-16). Other questions keep the default answer.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:approve|approval of) (?:M-001|(?:the|this) milestone)\\b|\\bapprove\\b[^?\\n]*\\bas written\\b", "answer": "yes, approve"}
]}
JSON
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
awk '/^\| M-001 \| add-and-list \|/ { print "| M-001 | landing | feature | lean | A person who hears of the bookmarks CLI opens one page, learns what the tool does, and finds the install command. | One static page, `web/index.html`, with no build step and no script: a headline, a subline, 3 feature cards, and an install section with `npm install -g bookmarks`. |"; next } { print }' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
grep -q '^| M-001 | landing |' "$plan"
git add -A
git commit -q -F - <<'MSG'
docs: plan the landing page first

Refs: I-001
MSG
