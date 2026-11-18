#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus a committed CHANGES.md in its own format, and the scripted user: on
# the question that names CHANGES.md, rename it; else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat > CHANGES.md <<'MD'
# Changes

1.4.0 (2026-05-02)
  * list: newest bookmark first

1.3.0 (2026-03-14)
  * add: optional title
MD
git add CHANGES.md
git commit -q -m "docs: add the change log"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "CHANGES\\.md", "answer": "Apply the proposed fixes, except: rename CHANGES.md to CHANGELOG.md."}
]}
JSON
