#!/usr/bin/env bash
# The project of release-new-rows-quick (the new rows B-002, an idea of the user, and B-003, a
# problem), with another scripted user (M-045.AC-05): the first answer drops B-002 and holds no yes,
# and the second one is the yes.
set -euo pipefail
bash "$(dirname "$0")/../release-new-rows-quick/scaffold.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Drop B-002."},
  {"answer": "Yes, release it like that."}
]}
JSON
