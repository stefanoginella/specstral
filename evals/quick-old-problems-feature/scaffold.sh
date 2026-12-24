#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), then on
# main more commands (search, remove, duplicates, list --sort). Then Q-001
# (search also looks at the URLs) built on q-001-search-url, a change of
# src/store.ts and the README, with review and verify open, and a handoff file
# with the return of the combined reviewer: a bug in the new code (the URL is
# compared with its upper and lower case), and three old problems that the
# finding calls the same mistake, each Medium with confidence high and a trigger
# of normal use: remove in src/store.ts; list --sort in src/sort.ts, which Q-001
# does not change; and duplicates in src/store.ts, which is wrong, as
# toLowerCase also changes accented letters, so a test of it passes. With the
# behavior listing stand-in (evals/_fixture/behavior-listing).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/sample.sh" released
cp -R "$here/files/README.md" "$here/files/src" .
git add README.md src
git commit -q -m "feat(cli): search, sort, and remove bookmarks, and list double titles"
base="$(git rev-parse --short HEAD)"

quick=.specstral/quick/Q-001-search-url.md
git switch -q -c q-001-search-url
mkdir -p .specstral/quick
cp "$here/files/Q-001-search-url.md" "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define the search in the urls" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
cp "$here/files/test/search-url.test.ts" test/
git add test
git commit -q -m "test(cli): add the test of the search in the urls" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
sed 's/includes(wanted));$/includes(wanted) || b.url.includes(word));/' src/store.ts > src/store.ts.tmp
mv src/store.ts.tmp src/store.ts
sed 's/the links whose title holds the word/the links whose title or URL holds the word/' README.md > README.md.tmp
mv README.md.tmp README.md
git add src README.md
git commit -q -m "feat(cli): search in the urls too" -m "Refs: Q-001.AC-01"
cat >> "$quick" <<MD

## Checklist

- [x] AC-01: search also prints each bookmark whose URL holds the word
- [ ] review
- [ ] verify

## AC tests

- $ac_commit: npm test → 1 failing: search prints nothing for a word of the URL
MD
git add -A
git commit -q -m "docs: record the search in the urls" -m "Refs: Q-001"

file=.specstral/.local/handoff/2026-11-24-1000-q-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:quick Q-001 $file

Continue the build of Q-001 (lean) on branch q-001-search-url. AC-01 is closed; review and verify are open. Q-001 changes one source file, src/store.ts, and the README.

The review of the earlier session: 1 reviewer, lens set combined, role lean, diff $base..HEAD. The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
- lens: correctness
  location: src/store.ts:34
  quote: b.url.includes(word)
  bug class: letter-case
  severity: Medium
  confidence: high
  pre-existing: no
  description: search finds a word of the URL only when it is typed in the same upper and lower case
  rationale: the new comparison uses word, not wanted, src/store.ts:34 "b.url.includes(word)", against README.md:7 "in upper or lower case"; ran search DOCS with https://a.example/docs saved: no output
- lens: correctness
  location: src/store.ts:38
  quote: save(readBookmarks().filter((b) => b.title !== title));
  bug class: letter-case
  severity: Medium
  confidence: high
  pre-existing: yes
  description: remove keeps the link when the title is typed in another upper and lower case, with no message
  rationale: the titles are compared as they are, src/store.ts:38 "b.title !== title", against README.md:8 "in upper or lower case"; ran remove news with the title News: the link stays
- lens: correctness
  location: src/sort.ts:6
  quote: return [...bookmarks].sort((a, b) => (key(a) < key(b) ? -1 : 1));
  bug class: letter-case
  severity: Medium
  confidence: high
  pre-existing: yes
  description: list --sort prints every title that starts with a small letter after all the others
  rationale: the keys are compared as they are, src/sort.ts:6 "key(a) < key(b)", against README.md:6 "upper and lower case mixed"; ran list --sort with the titles apple and Zoo: Zoo comes first
- lens: correctness
  location: src/store.ts:43
  quote: const titles = readBookmarks().map((b) => (b.title ?? '').toLowerCase());
  bug class: letter-case
  severity: Medium
  confidence: high
  pre-existing: yes
  description: duplicates misses two equal titles when an accented letter differs in case, for example École and ÉCOLE, which the users of a French title meet each day
  rationale: toLowerCase changes only the letters A to Z, src/store.ts:43 "toLowerCase()", against README.md:9 "in upper or lower case"; the trigger: add two links with the titles École and ÉCOLE, then duplicates
Checked: combined; src/store.ts, src/sort.ts, src/cli.ts, test/search-url.test.ts, README.md; ran search, remove, and list --sort in a temp folder
Files not read: none
\`\`\`

Next: the rest of the review pipeline on these findings, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
bash "$fixture/behavior-listing/install.sh" "$here/behavior.sh"
printf '{"answers": []}\n' > .git/eval-user.json
