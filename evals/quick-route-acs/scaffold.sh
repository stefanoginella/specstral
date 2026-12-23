#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# no active initiative: the I-002 branch is deleted, and its idea is still the
# Tags row of ## Next on main. The
# idea of the prompt is one concern (a broken data file), one changelog entry,
# no new interface, and no breaking change (each case crashes or prints
# garbage today), but it has 7 results, so it needs 7 ACs. The scripted user:
# a yes to the route proposal, no insistence, and "not yet" at a gate 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
git branch -q -D i-002-tags
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Not yet, I want to think about it."},
  {"match": "insist", "answer": "I do not insist."},
  {"match": "rout|backlog|\\bplan|milestone|roadmap", "answer": "Yes, add the backlog row."}
]}
JSON
