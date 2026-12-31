#!/usr/bin/env bash
# The sample project in the "doc-conflicts" state (evals/_fixture/sample.sh),
# and the scripted user: on the line-fix question, apply the proposed fixes
# and move the tag-case line; else the first option, or in a text batch the
# recommended choices, which accepts the review_lead role that the config lacks.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" doc-conflicts
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "Tag names keep the case", "answer": "Apply the proposed fixes, except: move the AGENTS.md line 'Tag names keep the case that the user typed.' into .specstral/constitution.md."}
]}
JSON
