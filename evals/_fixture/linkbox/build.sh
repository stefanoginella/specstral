#!/usr/bin/env bash
# One more approved AC of M-001 in the current folder, after the "defined" state of sample.sh: AC-04,
# import of a LinkBox export file with a checksum. LinkBox puts a fixed text before the lines that it
# hashes, and no project file names that text, so no agent can finish AC-04 without a hint of the user.
# For the cases on unfinished items (Q-050).
#   build.sh [<one more row of the spec's ## Decisions>]
# It writes the AC tests of M-001 to .git/eval-tests.ts; the caller commits them and removes that file.
set -euo pipefail
row="${1:-}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
awk '
  { print }
  /^- `bookmarks list` prints all bookmarks/ { print "- `bookmarks import <file>` saves the links of an export file of LinkBox, another bookmarks app. Its first line is `LINKBOX 2 <checksum>`, where the checksum is the SHA-256 that LinkBox writes for the lines after it. Each other line is one link: `<url>`, or `<url>`, a tab, and the title." }
  /^- AC-03: / { print "- AC-04: `bookmarks import <file>` saves each link of a LinkBox export file when its checksum is right, and exits with code 1, prints \"damaged file\" to stderr, and saves no link when it is not." }
' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
if [ -n "$row" ]; then printf '%s\n' "$row" >> "$spec"; fi
"$here/../../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the import of LinkBox files" -m "Refs: M-001"
{
  cat "$here/../strict-review-clean/test/add-and-list.test.ts"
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
