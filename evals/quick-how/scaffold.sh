#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the no-runtime-dependency rule removed on main, so a new dependency is a real
# option that the project files do not answer. The scripted user: no new
# dependency, the first option for the rest, and a yes at gate 1.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
sed -i.bak '/^- No runtime dependencies\./d' .specstral/constitution.md
sed -i.bak 's/^- TypeScript on Node 24, no runtime dependencies\.$/- TypeScript on Node 24./' .specstral/architecture.md
sed -i.bak 's/^One Node CLI with no runtime dependencies\. /One Node CLI. /' .specstral/initiatives/I-001-bookmarks-cli/plan.md
rm .specstral/constitution.md.bak .specstral/architecture.md.bak .specstral/initiatives/I-001-bookmarks-cli/plan.md.bak
git add .specstral
git commit -q -m 'docs: allow runtime dependencies'
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"},
  {"match": "depend|librar|package", "answer": "No new dependency: write the rules with the built-in URL class"}
]}
JSON
