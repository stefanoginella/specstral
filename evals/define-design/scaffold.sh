#!/usr/bin/env bash
# The sample project in the "design-planned" state (evals/_fixture/sample.sh),
# with a font pin in the M-001 scope sketch, and the scripted user: the first
# option, no existing design or sketches, the reference Hacker News for its
# dense, text-only rows (Q-032; the reference entries leave out the pick
# question, which names the tiles and "none fits", and the approval), and a
# yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" design-planned
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
sed 's/screens: the bookmark list and its empty state\./screens: the bookmark list and its empty state; pin: the font Atkinson Hyperlegible for all text./' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
grep -q 'pin: the font Atkinson Hyperlegible' "$plan"
git commit -q -a --amend --no-edit
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv[^?]*(M-001|milestone|as written)", "answer": "Yes, approve it as written"},
  {"match": "existing design|sketch|wireframe", "answer": "None: no existing design and no sketches"},
  {"tool": "ask", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir)", "answer": "Hacker News: its dense, text-only rows"},
  {"tool": "reply", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir)", "answer": "For the references: take Hacker News, for its dense, text-only rows. For every other question, use your recommended choice."}
]}
JSON
