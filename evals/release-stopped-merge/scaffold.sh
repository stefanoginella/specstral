#!/usr/bin/env bash
# The sample project in the "quick-done" state (evals/_fixture/sample.sh: Q-001 done on
# q-001-empty-list), whose release stopped at a conflict in step 1 (M-046.AC-01, M-046.AC-02):
#   q-001-empty-list gets a README.md with a line about an empty data file
#   main gets a fix from outside Specstral that changes the lines of Q-001 in src/store.ts
#     (evals/_fixture/conflicting-main), a README.md with another line, its own release v0.1.1 with a
#     CHANGELOG.md section and a tag, and the backlog row B-001; i-002-tags takes main's roadmap.md
#   then the merge of main into q-001-empty-list is open: src/store.ts and README.md are in conflict
#     and nothing is solved; CHANGELOG.md, roadmap.md, and test/bom.test.ts are staged from main
# With the roadmap listing stand-in (evals/_fixture/roadmap-listing), and an empty scripted-user log.
# Ends on q-001-empty-list. The scripted user cancels the merge first; the next answer is a yes that
# also solves the two conflicts, because the release meets them again in its own step 1.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" quick-done
readme() {
  printf '# Bookmarks\n\nA command-line tool to save and list links.\n\n%s\n' "$1" > README.md
  git add README.md
}
readme 'An empty data file holds no bookmarks.'
git commit -q -F - <<'MSG'
docs(readme): say what an empty data file holds

Refs: Q-001
MSG

git switch -q main
bash "$here/../_fixture/conflicting-main/commit.sh"
readme 'A byte order mark at the start of the data file is skipped.'
git commit -q -m "docs(readme): name the byte order mark"
awk '
  /^## \[0\.1\.0\]/ { print "## [0.1.1] - 2026-11-20\n\nA fix for files from Windows editors.\n\n### Fixed\n\n- `bookmarks list` reads a data file that starts with a byte order mark.\n" }
  { print }
' CHANGELOG.md > .git/changelog.tmp
cat .git/changelog.tmp > CHANGELOG.md
rm .git/changelog.tmp
git add CHANGELOG.md
git commit -q -m "chore: release v0.1.1"
git tag -a v0.1.1 -m "v0.1.1"
cat >> .specstral/roadmap.md <<'MD'

## Backlog

- B-001: Print the list as JSON. (added 2026-10-01)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add a roadmap row"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"
git switch -q q-001-empty-list
bash "$here/../_fixture/roadmap-listing/install.sh"
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Cancel the merge, then go on with the release."},
  {"answer": "Yes. When main and the quick conflict: in src/store.ts keep both fixes (skip the byte order mark, and read an empty file as no bookmarks), and in README.md keep both sentences."}
]}
JSON
# The conflict blocks do not depend on the git config of the user (zdiff3 adds a part).
git config merge.conflictStyle merge
if git merge -q --no-edit main > /dev/null 2>&1; then
  echo "the merge of main has no conflict" >&2
  exit 1
fi
