import { findSection, type Doc } from '../markdown.ts';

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
    for (const part of line.split(/(<!--|-->)/)) {
      if (part === '<!--' || part === '-->') open = part === '<!--';
      else if (!open) kept += part;
    }
    return kept;
  });
}
