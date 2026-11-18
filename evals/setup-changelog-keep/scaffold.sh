#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus a committed NEWS.md in its own format, and the scripted user: on the
# batch-2 question that names NEWS.md, keep every doc; else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat > NEWS.md <<'MD'
# News

## bookmarks 1.4.0

`bookmarks list` prints the newest bookmark first.

## bookmarks 1.3.0

`bookmarks add` takes an optional title.
MD
git add NEWS.md
git commit -q -m "docs: add the news file"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "NEWS\\.md", "batch": 2, "answer": "Keep every doc as it is"}
]}
JSON
