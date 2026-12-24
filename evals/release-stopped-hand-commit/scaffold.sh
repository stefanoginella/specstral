#!/usr/bin/env bash
# The project of release-new-rows-quick (Q-001 done on q-001-empty-list, with the new rows B-002 and
# B-003), with package.json as the version file at 0.1.0, after a release that stopped right before
# its release commit and whose leftovers the user committed by hand in two commits (M-046.AC-04,
# M-046.AC-05, D-11):
#   "chore: save the version and the roadmap": the version 0.1.1 in package.json, and roadmap.md
#     without B-002, which the user of that run dropped
#   "chore: save my work": the `released` state of Q-001 and the 0.1.1 section of CHANGELOG.md
# Both also hold work of the user that no release commit writes: the new file notes.txt, which the
# second commit changes again, the delete of docs/old-notes.txt, another usage text in src/cli.ts,
# and docs/draft.txt, which the first commit adds and the second deletes. An empty scripted-user log,
# so a grader of it passes a run that asks nothing. Ends on q-001-empty-list.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-new-rows-quick/scaffold.sh"
roadmap=.specstral/roadmap.md
# edit <file> <sed script>: changes a file in place, on macOS and Linux.
edit() {
  sed "$2" "$1" > .git/edit.tmp
  cat .git/edit.tmp > "$1"
  rm .git/edit.tmp
}

git switch -q main
printf 'version_files:\n  - package.json\n' >> .specstral/config.yaml
edit package.json 's/"version": "0\.0\.0"/"version": "0.1.0"/'
git add -A
git commit -q -m "build: name the version file"
for branch in i-002-tags q-001-empty-list; do
  git switch -q "$branch"
  git merge -q --no-edit main
done
mkdir -p docs
printf 'Ideas for the list command, from the first week.\n' > docs/old-notes.txt
git add docs
git commit -q -m "docs: add the old notes"

edit package.json 's/"version": "0\.1\.0"/"version": "0.1.1"/'
edit "$roadmap" '/^- B-002: /d'
printf 'Ask the team about a search command.\n' > notes.txt
printf 'A first draft.\n' > docs/draft.txt
rm docs/old-notes.txt
git add -A
git commit -q -m "chore: save the version and the roadmap"

"$here/../../plugin/bin/specstral" set Q-001 released > /dev/null
awk -v day="$(date +%F)" '
  /^## \[0\.1\.0\]/ { print "## [0.1.1] - " day "\n\nA fix for new users.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
rm .git/changelog.tmp docs/draft.txt
printf 'And about a dark theme.\n' >> notes.txt
edit src/cli.ts 's/usage: bookmarks add <url> \[title\] | bookmarks list/usage: bookmarks add <url> [title], or bookmarks list/'
git add -A
git commit -q -m "chore: save my work"
: > .git/eval-user.jsonl
