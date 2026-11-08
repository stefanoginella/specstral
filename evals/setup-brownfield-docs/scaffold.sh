#!/usr/bin/env bash
# The sample project in the "brownfield-docs" state (evals/_fixture/sample.sh),
# and the scripted user: no sandbox; on the doc-fate question, keep the old
# plan as a record; else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield-docs
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "plan-v1\\.md[`*]*\\s*(:|—|–|->|→)", "answer": "Apply your proposed fates, except: keep docs/plan-v1.md as a record."},
  {"match": "sandbox", "answer": "none"}
]}
JSON
