#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the no-runtime-dependency rule removed on main, so a new dependency is a real
# option that the project files do not answer. The scripted user: no new
# dependency, the first option for the rest, and a yes at gate 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
sed -i.bak '/^- No runtime dependencies\./d' .specstral/constitution.md
sed -i.bak 's/^- TypeScript on Node 24, no runtime dependencies\.$/- TypeScript on Node 24./' .specstral/architecture.md
rm .specstral/constitution.md.bak .specstral/architecture.md.bak
git add .specstral/constitution.md .specstral/architecture.md
git commit -q -m 'docs: allow runtime dependencies'
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"},
  {"match": "depend|librar|package|normali", "answer": "No new dependency: write the rules with the built-in URL class"}
]}
JSON
