import { existsSync, readFileSync } from 'node:fs';
import { findSection, parseDoc, type Doc } from '../markdown.ts';

// The record as it is now, not from the cache of the project: the session can have added a row since.
export const readRecord = (file: string): Doc | undefined => (existsSync(file) ? parseDoc(file, readFileSync(file, 'utf8')) : undefined);

// The lines of a `##` section of a record, from which the numbers and the rows of saved findings are read
// (.specstral/architecture/review-results.md ## Numbers and findings that come back): with the parts below
// its `###` headings, and without comments. A `<!--` inside a table row or a list item starts no comment:
// it is text of a finding, and as a comment it would hide each later row.
export function recordLines(doc: Doc, title: string): string[] {
  const section = findSection(doc, title);
  let open = false;
  return (section ? doc.lines.slice(section.start + 1, section.end) : []).map((line) => {
    if (!open && /^\s*(?:\||[-*] )/.test(line)) return line;
    let kept = '';
    for (let i = 0; i < line.length; ) {
      const mark = ['<!--', '-->'].find((m) => line.startsWith(m, i));
      if (mark) open = mark === '<!--';
      else if (!open) kept += line.charAt(i);
      i += mark?.length ?? 1;
    }
    return kept;
  });
}
