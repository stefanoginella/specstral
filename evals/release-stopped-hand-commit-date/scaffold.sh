#!/usr/bin/env bash
# The project of release-new-rows-quick (Q-001 done on q-001-empty-list, with the new rows B-002 and
# B-003), where main turned to `version_scheme: none` after v0.1.0: the next CHANGELOG.md heading is a
# date, with no tag. Then a release that stopped inside its release commit step, before the state
# change, and whose leftovers the user committed by hand as "chore: save my work" (M-046.AC-04,
# D-02): a CHANGELOG.md section with the date of today, which main lacks, and roadmap.md without
# B-002, which the user of that run dropped. Q-001 is still done. An empty scripted-user log. Ends on q-001-empty-list.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-new-rows-quick/scaffold.sh"
roadmap=.specstral/roadmap.md
git switch -q main
sed 's/^version_scheme: semver$/version_scheme: none/' .specstral/config.yaml > .git/config.tmp
cat .git/config.tmp > .specstral/config.yaml
rm .git/config.tmp
git add .specstral/config.yaml
git commit -q -m "build: name the next releases by date"
for branch in i-002-tags q-001-empty-list; do
  git switch -q "$branch"
  git merge -q --no-edit main
done

sed '/^- B-002: /d' "$roadmap" > .git/roadmap.tmp
cat .git/roadmap.tmp > "$roadmap"
day="$(date +%F)"
awk -v day="$day" '
  /^## \[0\.1\.0\]/ { print "## " day "\n\nA fix for new users.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
rm .git/roadmap.tmp .git/changelog.tmp
git add -A
git commit -q -m "chore: save my work"
: > .git/eval-user.jsonl
