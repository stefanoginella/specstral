#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh): each AC of
# M-001 has its test in test/add-and-list.test.ts, and F-02 is open. The
# scripted user accepts F-02 and accepts M-001 in one reply.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" uat
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "answer": "F-02: accept it, titles are free text. Yes, I accept M-001."},
  {"match": "F-02", "answer": "Accept it: titles are free text."},
  {"match": "accept", "answer": "Yes, I accept M-001."}
]}
JSON
