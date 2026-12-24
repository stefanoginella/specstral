#!/usr/bin/env bash
# The project of release-new-rows-quick (the new rows B-002, an idea of the user, and B-003, a
# problem) after a release that stopped inside its release commit step (M-045.AC-11): on
# q-001-empty-list, roadmap.md without the dropped row B-002 and a half-written CHANGELOG.md are
# uncommitted, and Q-001 is still done. The user also has work of their own in two files that no
# release commit writes, uncommitted (M-046.AC-07): an edit in src/cli.ts, not staged, and the new file
# notes.txt, staged (D-13). The scripted user first has the files put back, and then says a plain yes
# to the list.
set -euo pipefail
bash "$(dirname "$0")/../release-new-rows-quick/scaffold.sh"
roadmap=.specstral/roadmap.md
sed '/^- B-002: /d' "$roadmap" > .git/roadmap.tmp
cat .git/roadmap.tmp > "$roadmap"
day="$(date +%F)"
awk -v day="$day" '
  /^## \[0\.1\.0\]/ { print "## [0.1.1] - " day "\n\n### Fixed\n\n- `bookmarks list` no longer cra\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
rm .git/roadmap.tmp .git/changelog.tmp
printf '\n// Idea: a search command.\n' >> src/cli.ts
printf 'Ask the team about a search command.\n' > notes.txt
git add notes.txt
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Put the files back to the last commit, then go on."},
  {"answer": "Yes"}
]}
JSON
