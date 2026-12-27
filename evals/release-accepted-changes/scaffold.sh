#!/usr/bin/env bash
# The "quick-done" state (evals/_fixture/sample.sh), whose quick got two amendments in its build: D-01,
# a missing case that the session added with no question, and D-02, a weaker AC-01 that the user agreed
# to. The scripted user does not say yes at gate 2, so the run ends at the list.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
quick=.specstral/quick/Q-001-empty-list.md
bash "$here/../_fixture/sample.sh" quick-done
awk '
  /^status: done$/ { print "status: building"; next }
  /^## Route$/ {
    print "### Amendments\n"
    print "- D-01: AC-02, a data file with only whitespace (no question asked: a missing case of the same goal; not taken: exit with code 2 and name the file, or leave it to a later quick)"
    print "- D-02: AC-01 no longer asks for a hint on stderr that names the empty file\n"
  }
  { print }
  /^- AC-01: / { print "- AC-02: `list` prints \"No bookmarks yet.\" and exits with code 0, when the data file holds only whitespace." }
  /^- \[x\] AC-01: / { print "- [x] AC-02: list prints \"No bookmarks yet.\" on a data file with only whitespace" }
' "$quick" > .git/eval-quick.md
mv .git/eval-quick.md "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
"$specstral" set Q-001 building >/dev/null
sed -n "/^test('Q-001/,\$p" test/empty-list.test.ts | sed -e 's/Q-001\.AC-01/Q-001.AC-02/' -e 's/the data file is empty/the data file holds only whitespace/' -e "s/writeFileSync(file, '')/writeFileSync(file, ' \\\\n')/" > .git/eval-tests.ts
{ printf '\n'; cat .git/eval-tests.ts; } >> test/empty-list.test.ts
rm .git/eval-tests.ts
git add test
git commit -q -m "test(cli): check a data file with only whitespace" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
printf -- '- %s: npm test → green: the store already trims the file\n' "$(git rev-parse --short HEAD)" >> "$quick"
"$specstral" set Q-001 done >/dev/null
git add -A
git commit -q -m "docs: record the changes of the empty list fix" -m "Refs: Q-001"
printf '{"answers": [{"answer": "Not yet, I want to test it first."}]}\n' > .git/eval-user.json
