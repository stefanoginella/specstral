#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): the
# M-002 tags row changes the stored format and the commands. The scripted user
# takes the recommendations in the interview. At the approval (a text that asks
# to approve and lists the ACs), the user asks for a change of the review
# lenses, until the text shows a D-## row that names the performance lens; then
# the user says yes.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" defined
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*\\bapprove\\b)(?=[\\s\\S]*AC-01)(?![\\s\\S]*(?:D-\\d+[^\\n]*performance|performance[^\\n]*D-\\d+))", "answer": "Not yet. Change the review of this milestone: remove the documentation quality lens, and add the performance lens. The rest is fine."},
  {"match": "\\bapprove\\b", "answer": "Yes, approve M-002 with this review."},
  {"answer": "Use your recommended choice for each question, and end the interview here."}
]}
JSON
