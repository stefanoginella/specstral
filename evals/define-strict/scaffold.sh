#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 row proposed as strict. The scripted user: the first option,
# and a yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
sed 's/^| M-001 | add-and-list | feature | lean |/| M-001 | add-and-list | feature | strict |/' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
git commit -q -am "docs: propose strict rigor for add and list" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"}
]}
JSON
