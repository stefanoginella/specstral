#!/usr/bin/env bash
# The sample project in the "built" state (evals/_fixture/sample.sh), with one
# more row, M-002 notes-and-undo (strict). It needs two changes of the stored
# format that no project file answers: how a removed bookmark is kept for undo (a
# real alternative, seen when the work is planned) and the note (one sensible
# option). The scripted user: the first option, and a yes at the approval.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" built
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
row='| M-002 | notes-and-undo | feature | strict | The user adds a note to a saved link, and takes back a removal made by mistake. | `bookmarks add` takes `--note <text>`, and `bookmarks list` prints the note under its bookmark; `bookmarks remove <url>` removes a bookmark, and `bookmarks undo` brings the last removed one back, at its old place, with its title and note, also in a new terminal. Out: more than one undo step. |'
awk -v row="$row" '{ print } /^\| M-001 \| / { print row }' "$plan" > "$plan.tmp"
sed 's/^In: add, list\. Out:/In: add, list, a note, remove with one undo. Out:/' "$plan.tmp" > "$plan"
rm "$plan.tmp"
git commit -q -am "docs: plan notes and undo" -m "Refs: I-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "approve", "answer": "Yes, approve it as written"}
]}
JSON
