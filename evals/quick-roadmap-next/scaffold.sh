#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), plus
# a "Friendly errors" Next row on main that the idea of the prompt matches.
# The scripted user agrees to leave the idea to plan, and says "not yet" at
# gate 1, so a run that misses the match stops before a build.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Next

- Tags: group bookmarks by topic and list one topic at a time.
- Friendly errors: every error names what went wrong and prints the usage line.
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add a next row"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "^(?=[\\s\\S]*approv)(?=[\\s\\S]*AC-0)", "answer": "Not yet, I want to think about it."},
  {"match": "roadmap|next|friendly errors|rout|\\bplan", "answer": "Yes, leave it to /specstral:plan with that row."}
]}
JSON
