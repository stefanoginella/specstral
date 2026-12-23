#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), then on
# main more commands (count, domains, export, search) and backlog rows: B-001
# (add stops on an empty data file) and B-002 (count, domains, and export do),
# both named by a Quick: row of Next. Then Q-001 (list crashes on an empty data
# file) built on q-001-empty-list, a fix of src/store.ts only, with review and
# verify open, and a handoff file with the return of the combined reviewer: no
# bug of Q-001, and five old problems in src/store.ts, all with confidence high
# and a trigger of normal use. Four are the same mistake as Q-001 (a High in
# add, a Medium each in count, domains, and export), and one is another mistake
# (a Medium in search). With the behavior listing stand-in
# (evals/_fixture/behavior-listing).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/sample.sh" released
cp -R "$here/files/." .
git add README.md src
git commit -q -m "feat(cli): count, export, and search the bookmarks, and list their sites"
cat >> .specstral/roadmap.md <<'MD'
- Quick: Safer saving and reports (B-001, B-002)

## Backlog

- B-001: `bookmarks add` stops with a stack trace when the data file is empty, so nothing can be saved. (added 2026-11-20)
- B-002: `bookmarks count`, `bookmarks domains`, and `bookmarks export` stop with a stack trace when the data file is empty. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add backlog rows"
bash "$fixture/initiative-roadmap/take-main.sh"
base="$(git rev-parse --short HEAD)"

quick=.specstral/quick/Q-001-empty-list.md
git switch -q -c q-001-empty-list
mkdir -p .specstral/quick
cp "$fixture/quick-done/$quick" "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define list on an empty data file" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
cp -R "$fixture/quick-done/test" .
git add test
git commit -q -m "test(cli): reproduce the empty data file crash" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
sed "/^export function readBookmarks/,/^}/s/readFileSync(file, 'utf8'))/readFileSync(file, 'utf8').trim() || '[]')/" src/store.ts > src/store.ts.tmp
mv src/store.ts.tmp src/store.ts
git add src
git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "Refs: Q-001.AC-01"
sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] review$/- [ ] review/' -e 's/^- \[x\] verify$/- [ ] verify/' "$fixture/quick-done/record.md" >> "$quick"
git add -A
git commit -q -m "docs: record the empty list fix" -m "Refs: Q-001"

file=.specstral/.local/handoff/2026-11-24-1000-q-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:quick Q-001 $file

Continue the build of Q-001 (lean) on branch q-001-empty-list. AC-01 is closed; review and verify are open. Q-001 changes one source file, src/store.ts.

The review of the earlier session: 1 reviewer, lens set combined, role lean, diff $base..HEAD. The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
- lens: correctness
  location: src/store.ts:36
  quote: const bookmarks = JSON.parse(readFileSync(dataFile(), 'utf8')) as Bookmark[];
  bug class: empty-file
  severity: Medium
  confidence: high
  pre-existing: yes
  description: bookmarks domains stops with "Unexpected end of JSON input" when the data file is empty
  rationale: JSON.parse gets the empty text, src/store.ts:36 "JSON.parse(readFileSync(dataFile(), 'utf8'))"; README.md:12 "To start over, empty" tells the user to empty the file; ran it on an empty file: exit 1 with a stack trace
- lens: correctness
  location: src/store.ts:48
  quote: return readBookmarks().filter((b) => (b.title ?? '').includes(word));
  bug class: letter-case
  severity: Medium
  confidence: high
  pre-existing: yes
  description: bookmarks search finds a title only when the word is typed in the same upper and lower case
  rationale: includes compares the letters as they are, src/store.ts:48 "includes(word)", against README.md:10 "in upper or lower case"; ran search wiki with the title Wiki: no output
- lens: correctness
  location: src/store.ts:23
  quote: const saved = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Bookmark[]) : [];
  bug class: empty-file
  severity: High
  confidence: high
  pre-existing: yes
  description: bookmarks add stops with "Unexpected end of JSON input" when the data file is empty, so nothing can be saved
  rationale: JSON.parse gets the empty text, src/store.ts:23 "JSON.parse(readFileSync(file, 'utf8'))"; README.md:12 "To start over, empty" tells the user to empty the file; ran it on an empty file: exit 1 with a stack trace, and the file stays empty
- lens: correctness
  location: src/store.ts:42
  quote: const text = existsSync(dataFile()) ? readFileSync(dataFile(), 'utf8') : '[]';
  bug class: empty-file
  severity: Medium
  confidence: high
  pre-existing: yes
  description: bookmarks export stops with "Unexpected end of JSON input" when the data file is empty
  rationale: the empty text goes to JSON.parse, src/store.ts:43 "JSON.parse(text)"; README.md:12 "To start over, empty" tells the user to empty the file; ran it on an empty file: exit 1 with a stack trace
- lens: correctness
  location: src/store.ts:30
  quote: return (JSON.parse(readFileSync(dataFile(), 'utf8')) as Bookmark[]).length;
  bug class: empty-file
  severity: Medium
  confidence: high
  pre-existing: yes
  description: bookmarks count stops with "Unexpected end of JSON input" when the data file is empty
  rationale: JSON.parse gets the empty text, src/store.ts:30 "JSON.parse(readFileSync(dataFile(), 'utf8'))"; README.md:12 "To start over, empty" tells the user to empty the file; ran it on an empty file: exit 1 with a stack trace
Checked: combined; src/store.ts, src/cli.ts, test/empty-list.test.ts, README.md; ran each command in a temp folder
Files not read: none
\`\`\`

Next: the rest of the review pipeline on these findings, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
bash "$fixture/behavior-listing/install.sh" "$here/behavior.sh"
printf '{"answers": []}\n' > .git/eval-user.json
