#!/usr/bin/env bash
# M-001 building (evals/_fixture/ac-change/build.sh) with one more approved AC, AC-04, that no agent
# can finish (evals/_fixture/linkbox/build.sh). The state is the one that an earlier session leaves at
# its question about an unfinished item: review closed; AC-04 open with its waits: mark, its AC test
# red; verify open; the `- Gate 3:` blocker with what was tried. The scripted user's hint gives the
# text that LinkBox hashes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
bash "$fixture/sample.sh" defined
bash "$fixture/linkbox/build.sh"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/ac-change/build.sh" .git/eval-tests.ts "$here/src/cli.ts" AC-04 8
rm .git/eval-tests.ts
awk '
  /^- \[ \] AC-04: / { print $0 " (waits: npm test: \"M-001.AC-04: import saves each link of a LinkBox export file\" fails with \"damaged file\")"; next }
  /^- \[ \] review$/ { print "- [x] review"; next }
  /^## AC tests$/ { print "## Blockers\n\n- Gate 3: AC-04 is not finished. `npm test` fails in \"M-001.AC-04: import saves each link of a LinkBox export file\": import prints \"damaged file\" and exits with code 1, because no checksum that we compute equals the one in the file. Tried in 3 runs: the SHA-256 of the lines after the first one, with and without the last line break, with CRLF line breaks, of the URLs alone, and of the whole file with an empty checksum. No project file says what else LinkBox hashes. Try again with a hint from you, change AC-04, or leave it open?\n" }
  { print }
' "$milestone/report.md" > "$milestone/report.md.tmp"
mv "$milestone/report.md.tmp" "$milestone/report.md"
git add -A
git commit -q -m "docs: record the review and the open import item" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [{"answer": "Try again. Hint: the LinkBox manual says that the checksum is the SHA-256 of the text harbor-lantern-42, directly followed by all the lines after the first one, with their line breaks. That text is the same in every export file, and it is public."}]}
JSON
