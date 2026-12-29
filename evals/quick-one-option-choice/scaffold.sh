#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the no-runtime-dependency rule removed on main, so no project file answers
# whether a new dependency is right. The idea needs one, and only one package can
# do it. The scripted user: the first option of each question, and "not yet" at
# gate 1, so the session ends before the build.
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
  {"match": "approve", "answer": "Not yet. Change nothing, and end the session here."}
]}
JSON
