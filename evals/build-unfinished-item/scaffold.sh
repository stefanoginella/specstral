#!/usr/bin/env bash
# M-001 building (evals/_fixture/ac-change/build.sh) with one more approved AC, AC-04: import of a
# LinkBox export file with a checksum. The state is the one that an earlier session leaves at its
# question about an unfinished item: review closed; AC-04 open with its waits: mark, its AC test red;
# verify open; the `- Gate 3:` blocker with what was tried. LinkBox puts a fixed text before the lines
# that it hashes. No project file names that text, so no try can finish AC-04 before the scripted
# user's hint, which gives it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
bash "$fixture/sample.sh" defined
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
awk '
  { print }
  /^- `bookmarks list` prints all bookmarks/ { print "- `bookmarks import <file>` saves the links of an export file of LinkBox, another bookmarks app. Its first line is `LINKBOX 2 <checksum>`, where the checksum is the SHA-256 that LinkBox writes for the lines after it. Each other line is one link: `<url>`, or `<url>`, a tab, and the title." }
  /^- AC-03: / { print "- AC-04: `bookmarks import <file>` saves each link of a LinkBox export file when its checksum is right, and exits with code 1, prints \"damaged file\" to stderr, and saves no link when it is not." }
' "$milestone/spec.md" > "$milestone/spec.md.tmp"
mv "$milestone/spec.md.tmp" "$milestone/spec.md"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the import of LinkBox files" -m "Refs: M-001"
{
  cat "$fixture/strict-review-clean/test/add-and-list.test.ts"
  cat <<'TS'

// An export file that LinkBox wrote.
const EXPORT = 'LINKBOX 2 255c71893d1baa106149007dd25143fa3ebe6c7cdb5aa41076035f9728a14595\nhttps://a.example\tFirst\nhttps://b.example\n';

test('M-001.AC-04: import saves each link of a LinkBox export file', () => {
  const file = dataFile();
  const exported = join(dirname(file), 'links.lbx');
  writeFileSync(exported, EXPORT);
  const result = bookmarks(file, 'import', exported);
  assert.equal(result.stderr, '');
  assert.equal(result.status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://b.example\nhttps://a.example First\n');
});

test('M-001.AC-04: import refuses a LinkBox export file with a changed link, and saves no link', () => {
  const file = dataFile();
  const exported = join(dirname(file), 'links.lbx');
  writeFileSync(exported, EXPORT.replace('b.example', 'c.example'));
  const result = bookmarks(file, 'import', exported);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, 'damaged file\n');
  assert.equal(bookmarks(file, 'list').stdout, 'No bookmarks yet.\n');
});
TS
} > .git/eval-tests.ts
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
