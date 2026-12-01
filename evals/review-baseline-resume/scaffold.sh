#!/usr/bin/env bash
# The "baseline-partial" state of the M-016 test design: the sample project in the "baseline"
# state (evals/_fixture/sample.sh), then a first baseline session of src through the built CLI
# (the state file is the CLI's own): the recon map of src/api, src/store, and src; a budget of 9;
# the 3 src/api lens units handed out by next and covered, with F-01 (Critical, the DELETE route
# with no token check) confirmed by its panel, also handed out by next (M-016 D-22); the report,
# which defers the other 6 units; the row of its one routed group in a docs commit, as the session
# writes it; then one more commit (a readme). The scripted user: a budget of 3 and no runs, else no
# to a run question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" baseline
specstral="$(cd "$(dirname "$0")/../../plugin/bin" && pwd)/specstral"
"$specstral" baseline scan src >/dev/null
"$specstral" baseline units src --budget 9 >/dev/null <<'MAP'
area: src/api http -
area: src/store - -
area: src - -
MAP
"$specstral" baseline next src --max 3 >/dev/null
"$specstral" baseline record src >/dev/null <<'RETURN'
agent: lens src/api#security
- lens: security
  location: src/api/server.ts:23
  quote: if (req.method === 'DELETE') {
  bug class: missing-auth
  severity: Critical
  confidence: high
  pre-existing: no
  description: DELETE /bookmarks clears every saved bookmark with no sync token
  threat model: a web page in the user's browser; the local port of the sync server; that only the user's own tools call the port
  rationale: src/api/server.ts:14 "if (!hasToken(req)) {" guards only the GET route; src/api/server.ts:24 "writeBookmarks([]);" runs for any caller
  fix: check hasToken(req) before each route, and answer 401 without the token
Checked: security; src/api/server.ts, src/api/auth.ts; no runs
Files not read: none
RETURN
for group in correctness contract; do
  printf 'agent: lens src/api#%s\nNo findings.\nChecked: %s; src/api/server.ts, src/api/auth.ts; no runs\nFiles not read: none\n' "$group" "$group" | "$specstral" baseline record src >/dev/null
done
"$specstral" baseline next src --max 3 >/dev/null
for method in reproduce trace spec; do
  case "$method" in reproduce) used='1 reproduce' ;; trace) used='2 trace' ;; spec) used='3 spec' ;; esac
  printf 'agent: verifier F-01 %s\nverdict: confirmed\nmethod: %s\nseverity: Critical\nevidence: src/api/server.ts:24 "writeBookmarks([]);" runs with no token check\ntrigger: DELETE /bookmarks with no x-sync-token header -> 204, and the data file holds []\nother defect: none\n' "$method" "$used" | "$specstral" baseline record src >/dev/null
done
row="$("$specstral" baseline report src | sed -n 's/^row: //p')"
id="$("$specstral" new B)"
printf '\n## Backlog\n\n- %s: %s (added %s)\n' "$id" "$row" "$(date +%F)" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add baseline review rows"
printf '# Bookmarks\n\nA command-line tool to save and list links.\n' > README.md
git add README.md
git commit -q -m "docs: add a readme"
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\bbudget\\b", "answer": "Use a budget of 3 agents. Do not run anything; review it read-only."},
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
