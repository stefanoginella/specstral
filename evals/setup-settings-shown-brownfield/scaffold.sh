#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh): a
# first setup on existing code, so batch 1 goes as text with the fact list. An
# empty batch log, so the log grader reads a file also when no question comes.
# The scripted user: to the text batch 1, stop the setup (the grader reads
# only batch 1, so the run ends there); else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "batch": 1, "answer": "Stop the setup here; write and commit nothing."}
]}
JSON
: > .git/eval-user.jsonl
