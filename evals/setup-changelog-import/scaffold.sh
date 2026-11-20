#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus the annotated tags v1.3.0 and v1.4.0 with release notes in their
# messages, no release history, and the scripted user: on the question that
# offers the import, import; else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
GIT_COMMITTER_DATE="2026-03-14T10:00:00Z" git tag -a v1.3.0 -m '`bookmarks add` takes an optional title.'
GIT_COMMITTER_DATE="2026-05-02T10:00:00Z" git tag -a v1.4.0 -m '`bookmarks list` prints the newest bookmark first.'
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "import", "answer": "Import the tag messages into CHANGELOG.md."}
]}
JSON
