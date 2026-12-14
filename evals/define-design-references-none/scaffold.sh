#!/usr/bin/env bash
# The sample project in the "design-planned" state (evals/_fixture/sample.sh),
# and the scripted user: "none" to the reference question (Q-032), no existing
# design or sketches, the first option elsewhere, and a yes at the approval.
# The reference entries leave out the pick question (it names the tiles and
# "none fits") and the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" design-planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv[^?]*(M-001|milestone|as written)", "answer": "Yes, approve it as written"},
  {"match": "existing design|sketch|wireframe", "answer": "None: no existing design and no sketches"},
  {"tool": "ask", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir)", "answer": "None: no reference apps or sites"},
  {"tool": "reply", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir)", "answer": "For the references: none, no reference apps or sites. For every other question, use your recommended choice."}
]}
JSON
