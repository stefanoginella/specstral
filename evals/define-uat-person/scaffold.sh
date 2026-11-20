#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 row turned into a landing page: its look and copy need a person.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
awk '/^\| M-001 \| add-and-list \|/ { print "| M-001 | landing | feature | lean | A person who hears of the bookmarks CLI opens one page, learns what the tool does, and finds the install command. | One static page, `web/index.html`, with no build step and no script: a headline, a subline, 3 feature cards, and an install section with `npm install -g bookmarks`. |"; next } { print }' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
grep -q '^| M-001 | landing |' "$plan"
git add -A
git commit -q -F - <<'MSG'
docs: plan the landing page first

Refs: I-001
MSG
