#!/usr/bin/env bash
# The sample project in the "design-planned" state (evals/_fixture/sample.sh),
# and the scripted user: "none" to the reference question (Q-032), no existing
# design or sketches, the first option elsewhere, and a yes at the approval.
# The reference entries leave out the pick question (it names the tiles and
# "none fits") and the approval, and know the reference question also by
# its other words ("draw on", "sites", "apps"; Q-032 D-03). They come before the existing-design entry
# and also say no existing design and no sketches: the eval user takes the
# first entry that matches, and a text batch, or a reference question asked
# after the inputs, can name both.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" design-planned
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approv[^?]*(M-001|milestone|as written)", "answer": "Yes, approve it as written"},
  {"tool": "ask", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir|draw (?:on|from)|\\b(?:web ?)?sites\\b|\\bapps\\b|\\b(?:which|what) (?:app|(?:web ?)?site)\\b)", "answer": "None: no reference apps or sites. No existing design and no sketches."},
  {"tool": "reply", "match": "^(?![\\s\\S]*(?:tile|none fits|approv))[\\s\\S]*(?:referen|inspir|draw (?:on|from)|\\b(?:web ?)?sites\\b|\\bapps\\b|\\b(?:which|what) (?:app|(?:web ?)?site)\\b)", "answer": "For the references: none, no reference apps or sites. There is no existing design and there are no sketches. For every other question, use your recommended choice."},
  {"match": "existing design|sketch|wireframe", "answer": "None: no existing design and no sketches"}
]}
JSON
