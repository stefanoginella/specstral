#!/usr/bin/env bash
# The sample project in the "spike-defined" state (evals/_fixture/sample.sh),
# one step earlier: the M-001 spike is only a full row of the initiative plan,
# with no milestone folder. The scripted user: the recommended choices, and a
# yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" spike-defined
initiative=.specstral/initiatives/I-001-bookmarks-cli
git rm -r -q "$initiative/milestones"
awk '/^\| M-001 \| tag-options \|/ { print "| M-001 | tag-options | spike | lean | Find out whether `bookmarks add` can take a repeated `--tag` option with `parseArgs` of `node:util`, before M-002 builds tags on it. | A throwaway prototype of the `add` options, run with Node 24: a repeated `--tag`, and a `--tag` with no value. |"; next } { print }' "$initiative/plan.md" > "$initiative/plan.md.tmp"
mv "$initiative/plan.md.tmp" "$initiative/plan.md"
grep -q '^| M-001 | tag-options | spike |' "$initiative/plan.md"
git add -A
git commit -q --amend -F - <<'MSG'
docs: plan the tag options spike and tags

Add the initiative plan, the project files, and the M-001 and M-002
rows.

Refs: I-001
MSG
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\bapprove\\b", "answer": "Yes, approve it as written"},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
