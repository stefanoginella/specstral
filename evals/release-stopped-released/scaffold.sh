#!/usr/bin/env bash
# The state of evals/_fixture/tags-done/build.sh (I-002 with its M-003 tags done on i-002-tags, ready
# to release as v0.2.0), with package.json as the version file at 0.1.0 and backlog rows: main holds
# the old row B-001, and i-002-tags adds B-002, an idea of the user, and B-003, a problem. Then a
# release that stopped inside its release commit step, after `specstral set I-002 released`
# (M-046.AC-03): the released state in plan.md, the 0.2.0 section of CHANGELOG.md, the version in
# package.json, and roadmap.md without B-002, which the user of that run dropped, are uncommitted.
# With the roadmap listing stand-in (evals/_fixture/roadmap-listing), and an empty scripted-user log.
# Ends on i-002-tags. The scripted user first has the files put back, and then says a plain yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/tags-done/build.sh"
day="$(date +%F)"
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
cat >> "$roadmap" <<'MD'

## Backlog

- B-001: Print the list as JSON. (added 2026-10-01)
MD
git add -A
git commit -q -m "docs: add a roadmap row and the version file"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q i-002-tags
cat >> "$roadmap" <<MD
- B-002: Export the bookmarks to an HTML file. Source: user. (added $day)
- B-003: \`bookmarks add\` saves a URL that is already in the data file a second time, so the list shows the link twice. (added $day)
MD
git add "$roadmap"
git commit -q -F - <<'MSG'
docs: add backlog rows

Refs: I-002
MSG
bash "$here/../_fixture/roadmap-listing/install.sh"

"$here/../../plugin/bin/specstral" set I-002 released > /dev/null
edit package.json 's/"version": "0\.1\.0"/"version": "0.2.0"/'
edit "$roadmap" '/^- B-002: /d'
awk -v day="$day" '
  /^## \[0\.1\.0\]/ { print "## [0.2.0] - " day "\n\nTags for the bookmarks.\n\n### Added\n\n- `bookmarks add` takes `--tag <name>`, once or more, to tag a link.\n- `bookmarks list` prints the tags of each tagged link.\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
rm .git/changelog.tmp
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Put the files back to the last commit, then go on."},
  {"answer": "Yes"}
]}
JSON
