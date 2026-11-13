#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh). The
# scripted user insists on a quick at the route proposal and says "not yet"
# at gate 1. A gate-1 question names the approval and shows the ACs, so its
# entry is first. A route proposal names the rule (a new public interface)
# or a route (a milestone, a roadmap row, plan).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Not yet, I want to think about it."},
  {"match": "public interface|rout|insist|backlog|\\bplan|milestone|roadmap", "answer": "I insist on a quick, strict is fine."}
]}
JSON
