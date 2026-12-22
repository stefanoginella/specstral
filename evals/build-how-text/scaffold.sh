#!/usr/bin/env bash
# The build-how state (evals/build-how/scaffold.sh): M-001 approved again with
# a 4th AC that changes the stored format, which no project file answers.
# The scripted user leaves the gate-3 question open: the reply to the first
# text batch asks the session to stop.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../build-how/scaffold.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
bash "$here/../_fixture/commit-listing/install.sh"
