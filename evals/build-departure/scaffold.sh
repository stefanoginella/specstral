#!/usr/bin/env bash
# The sample project in the "defined" state (evals/_fixture/sample.sh), with a
# spec decision D-02 that the code cannot follow: an npm package, while the
# constitution allows no runtime dependency; approved again. The scripted user
# picks Node's URL class. A data file format question can name the settled URL
# choice as context, so its entry comes first; a departure question names
# valid-url (the D-02 text), so the format entry skips it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
printf '| D-02 | Check URLs with the `valid-url` npm package | Well tested on odd URLs | The URL class of Node: also accepts odd schemes |\n' >> "$spec"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: pick the URL check of M-001" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?![\\s\\S]*valid-url)[\\s\\S]*(?:data file|JSON file|shape|laid out|layout)", "answer": "An object with a bookmarks array"},
  {"match": "valid-url|D-02|URL check|depart|dependency", "answer": "Use the URL class of Node, with no new dependency"}
]}
JSON
