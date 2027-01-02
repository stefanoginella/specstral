#!/usr/bin/env bash
# The sample project in the "supersedes-defined" state (evals/_fixture/sample.sh: M-003 tags, feature, lean,
# approved), with M-003 building and the code map of its explorer saved with `specstral result add` in the step
# explore-1, at the commit of the approval. In the current folder; ends on i-002-tags with a clean tree.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
bash "$here/../sample.sh" supersedes-defined
"$specstral" set M-003 building >/dev/null
"$specstral" result add M-003 explore-1 explorer >/dev/null <<'RESULT'
files:
  - src/store.ts: the Bookmark type gets the optional field tags (D-01)
  - src/cli.ts: add parses --tag with parseArgs (D-02) and checks each name, and list prints the tags in brackets
new files: none
tests: test/add-and-list.test.ts: dataFile() and bookmarks() run the CLI on a temporary data file; the M-001.AC-01 test checks the old list output
docs: none
major HOW choices: none
map: src/cli.ts reads the command and its arguments from process.argv, and calls addBookmark and readBookmarks of src/store.ts
  src/store.ts keeps the bookmarks oldest first in one JSON array, and cli.ts reverses it for list
  a title is the one argument after the URL
unknown: none
RESULT
