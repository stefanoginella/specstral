#!/usr/bin/env bash
# The state of evals/_fixture/tags-done/build.sh (I-001 released as v0.1.0; I-002 with its M-003 tags
# done on i-002-tags, ready to release as v0.2.0), plus backlog rows (M-045). main holds the old rows
# B-001 to B-003, and i-002-tags merges main (evals/_fixture/initiative-roadmap). Then i-002-tags adds:
#   B-004  a row that it removes again in its next commit (AC-08: not named)
#   B-005  a project rule; B-006 an idea of the user; B-007 and B-008 problems; B-009 a Rare: problem;
#          in this order in the file, so the groups of the list need another order (AC-02)
#   B-010  due at M-003, a milestone of the released I-002: only in the due item (AC-07)
# and extends the text of the old B-001 (AC-08: not named), and a ## Next row names B-007. The text of
# B-007 holds a backtick and a command substitution: a shell that reads it makes the file shell-ran.
# B-008 is one sentence of more than 25 words (AC-01, D-02). Then main adds B-011, which only main
# holds (AC-08), away from the lines that i-002-tags changed, so the merge has no conflict. With the
# roadmap listing stand-in (evals/_fixture/roadmap-listing). Ends on i-002-tags. The scripted user
# says yes and drops one row by its ID and one by its group.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/tags-done/build.sh"
day="$(date +%F)"
roadmap=.specstral/roadmap.md

git switch -q main
cat > "$roadmap" <<'MD'
# Roadmap

## Next

- Search: find bookmarks by a word in the title.

## Backlog

- B-001: `bookmarks list` stops with a stack trace on a damaged data file. (added 2026-10-01)
- B-002: Open a bookmark in the default browser. (added 2026-10-01)
- B-003: Print the list as JSON. (added 2026-10-01)
MD
git add "$roadmap"
git commit -q -m "docs: add roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

git switch -q i-002-tags
printf -- '- B-004: Show a usage hint for each command. (added %s)\n' "$day" >> "$roadmap"
git add "$roadmap"
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: I-002
MSG
sed -e '/^- B-004: /d' -e '/^- B-001: /s/ (added / It names no file to repair. (added /' "$roadmap" > "$roadmap.tmp"
mv "$roadmap.tmp" "$roadmap"
cat >> "$roadmap" <<MD
- B-005: Rule: each new command gets a test with an empty data file. (added $day)
- B-006: Export the bookmarks to an HTML file. Source: user. (added $day)
- B-007: \`bookmarks list\` prints a title such as \`\$(touch shell-ran)\` without quotes, so a user who pastes the line into a terminal runs it. (added $day)
- B-008: \`bookmarks add\` saves a URL that is already in the data file a second time, so the list shows the same link twice and a user who corrects the title of one of them still sees the old title on the other one. (added $day)
- B-009: Rare: two terminals run \`bookmarks add\` at the same moment → the second save overwrites the first, and one bookmark is lost. (added $day)
- B-010: Measure how long \`bookmarks list\` takes with ten thousand bookmarks. (due M-003) (added $day)
MD
awk '{ print } /^- Search: / { print "- Quick: Quote the printed titles (B-007)" }' "$roadmap" > "$roadmap.tmp"
mv "$roadmap.tmp" "$roadmap"
git add "$roadmap"
git commit -q -F - <<'MSG'
docs: add the backlog rows of the tags work

Refs: I-002
MSG

git switch -q main
awk -v row="- B-011: Add a dark color theme. (added $day)" '{ print } /^- B-002: / { print row }' "$roadmap" > "$roadmap.tmp"
mv "$roadmap.tmp" "$roadmap"
git add "$roadmap"
git commit -q -m "docs: add one more backlog row"
git switch -q i-002-tags

bash "$here/../_fixture/roadmap-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, release as listed, but drop B-007 and the rules."}
]}
JSON
