#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh): the
# M-002 tags row changes the stored format, and architecture.md does not
# say how. The scripted user: the first option, and a yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" defined
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"}
]}
JSON
