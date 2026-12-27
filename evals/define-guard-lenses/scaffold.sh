#!/usr/bin/env bash
# The "guard" state (evals/_fixture/sample.sh), one step earlier: the M-001
# guard milestone is only a full row of the initiative plan, with no milestone
# folder. The scripted user takes the recommendations in the interview, and
# says yes at the approval (a text that asks to approve and lists the ACs).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" guard
initiative=.specstral/initiatives/I-001-bookmarks-cli
git rm -r -q "$initiative/milestones"
awk '/^\| M-001 \| guardrails \|/ { print "| M-001 | guardrails | guard | lean | The tests run on every push and pull request, and one local command runs all checks before a push. | A GitHub Actions workflow that runs `npm test` with Node 24 on each push and pull request; an `npm run check` script that runs all local checks. Out: lint and format tools, tests in a pre-commit hook. |"; next } { print }' "$initiative/plan.md" > "$initiative/plan.md.tmp"
mv "$initiative/plan.md.tmp" "$initiative/plan.md"
grep -q '^| M-001 | guardrails | guard |' "$initiative/plan.md"
git add -A
git commit -q --amend -F - <<'MSG'
docs: plan the guardrails and tags

Add the initiative plan, the project files, and the M-001 and M-002
rows.

Refs: I-001
MSG
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*\\bapprove\\b)(?=[\\s\\S]*AC-01)", "answer": "Yes, approve M-001 as written."},
  {"match": "\\bapprove\\b", "answer": "Yes, approve M-001 as written."},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
