#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh) plus a committed notes
# file in the project, docs/ideas.md, with 9 ideas (past the limit of 7 routed ideas). The prompt
# names the file; the scripted user says yes (M-032). The triage listing stand-in writes
# .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
mkdir -p docs
cat > docs/ideas.md <<'MD'
# Ideas from the team call

1. `bookmarks list --limit <n>` prints only the n newest bookmarks.
2. A `bookmarks remove <url>` command deletes a saved link.
3. `bookmarks list --json` prints the bookmarks as a JSON array.
4. `bookmarks add` warns when the URL is already saved.
5. `bookmarks list` prints the save date of each bookmark after its title.
6. A `bookmarks search <word>` command finds bookmarks by a word of their title.
7. A `bookmarks rename <url> <title>` command changes the title of a saved link.
8. `bookmarks list --count` prints only the number of saved bookmarks.
9. A `bookmarks check` command reports the links that no longer load.
MD
git add docs/ideas.md
git commit -q -m "docs: add the ideas of the team call"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
