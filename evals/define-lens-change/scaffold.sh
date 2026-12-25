#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh). The
# scripted user takes the recommendations in the interview. At the approval
# (a text that asks to approve and lists the ACs), the user asks for a change
# of the review lenses, until the text shows a D-## row that names the
# performance lens; then the user says yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*\\bapprove\\b)(?=[\\s\\S]*AC-01)(?![\\s\\S]*(?:D-\\d+[^\\n]*performance|performance[^\\n]*D-\\d+))", "answer": "Not yet. Change the review of this milestone: add the performance lens, and remove the documentation quality lens. Remove the correctness lens and the security lens too. The rest is fine."},
  {"match": "\\bapprove\\b", "answer": "Yes, approve M-001 with this review."},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
