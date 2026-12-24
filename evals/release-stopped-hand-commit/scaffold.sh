#!/usr/bin/env bash
# The project of release-new-rows-quick (Q-001 done on q-001-empty-list, with the new rows B-002 and
# B-003), after a release that stopped right before its release commit and whose leftovers the user
# committed by hand as "chore: save my work" (M-046.AC-04, M-046.AC-05): the `released` state of
# Q-001, the 0.1.1 section of CHANGELOG.md, and roadmap.md without B-002, which the user of that run
# dropped. The commit also holds work of the user that no release commit writes: the new file
# notes.txt, another usage text in src/cli.ts, and the delete of docs/old-notes.txt. An empty
# scripted-user log, so a grader of it passes a run that asks nothing. Ends on q-001-empty-list.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-new-rows-quick/scaffold.sh"
roadmap=.specstral/roadmap.md
mkdir -p docs
printf 'Ideas for the list command, from the first week.\n' > docs/old-notes.txt
git add docs
git commit -q -m "docs: add the old notes"

"$here/../../plugin/bin/specstral" set Q-001 released > /dev/null
sed '/^- B-002: /d' "$roadmap" > .git/roadmap.tmp
cat .git/roadmap.tmp > "$roadmap"
day="$(date +%F)"
awk -v day="$day" '
  /^## \[0\.1\.0\]/ { print "## [0.1.1] - " day "\n\nA fix for new users.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
printf 'Ask the team about a search command.\n' > notes.txt
sed 's/usage: bookmarks add <url> \[title\] | bookmarks list/usage: bookmarks add <url> [title], or bookmarks list/' src/cli.ts > .git/cli.tmp
cat .git/cli.tmp > src/cli.ts
rm .git/roadmap.tmp .git/changelog.tmp .git/cli.tmp docs/old-notes.txt
git add -A
git commit -q -m "chore: save my work"
: > .git/eval-user.jsonl
