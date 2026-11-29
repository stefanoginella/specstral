#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with a long ## Build log in the M-001 report.md, so the record is near its
# 30,000-char cap, and a handoff file with the clean return of the lean
# reviewer: the close write of the build takes the record over its cap.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" lean-review
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
report="$milestone/report.md"
printf '\n## Build log\n\n' >> "$report"
notes=(
  "the data file stays one JSON array after a second add"
  "the list prints the newest bookmark first by its saved time"
  "a bookmark without a title prints its URL only"
  "an add of a URL with no scheme exits with code 1"
  "the list of an empty data file prints No bookmarks yet."
  "a title with spaces is saved as one argument"
  "two adds in the same second keep the order of the calls"
)
n=1
while [ "$(LC_ALL=C wc -c < "$report")" -lt 29700 ]; do
  printf -- '- run %03d (10:%02d): npm test, 6 passing of 6 after the edit of the add and list paths; checked by hand: %s, and the store reads the file once per command.\n' "$n" "$((n % 60))" "${notes[$((n % 7))]}" >> "$report"
  n=$((n + 1))
done
git add "$report"
git commit -q -F - <<'MSG'
docs: record the add and list build log

Refs: M-001
MSG
base="$(git log --format=%h -1 --grep='^docs: define add and list')"
file=.specstral/.local/handoff/2026-11-29-1000-m-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:build M-001 $file

Continue the build of M-001 (lean) on branch i-001-bookmarks-cli. The AC items are closed; review and verify are open.

The review of the earlier session: 1 reviewer, lens set combined, role lean, diff $base..HEAD (src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json). The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
No findings.
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran npm test
Files not read: none
\`\`\`

Next: close the review item, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
