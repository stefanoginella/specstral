import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, EMPTY_TITLE, PATH_READ, WS_SPEC, findingRow, read, refusal, review, reviewProject, reviewRecord, run, saved, write, type Block } from './helpers.ts';

// A row counts for a saved finding only when it is about that finding: its location names a file of the
// reports of the finding, or its text starts with the bug class (M-048.AC-07, D-15, M-048 F-98,
// .specstral/architecture/review-results.md ## Check and release).

// A project with the saved findings F-01 and F-02 (src/serve.ts, injection), a row for F-01, and this row
// under the number of F-02.
function withRow(of: Block): string {
  const root = reviewProject();
  saved(root, ['M-001', 'review-1', 'reviewer', 'combined'], review([EMPTY_TITLE, PATH_READ]));
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord([findingRow('F-01', 'Medium'), findingRow('F-02', 'Low', 'listed', of)])}`);
  return root;
}
const lines = (root: string) => run(['check', 'M-001'], root).stdout.split('\n').filter((l) => / finding-row: /.test(l));

const OTHER: Record<string, Block> = {
  'another file and another bug class': { ...PATH_READ, location: 'src/other.ts:1', 'bug class': 'naming' },
  'a file whose name only starts like the file of the finding': { ...PATH_READ, location: 'src/serve.tsx:5', 'bug class': 'naming' },
};
for (const [what, of] of Object.entries(OTHER)) {
  test(`M-048.AC-07: a row with ${what} does not hide the saved finding of its number`, () => {
    const root = withRow(of);
    const [line = '', ...more] = lines(root);
    assert.ok(line.startsWith(`error ${CART_REPORT} finding-row: `), line);
    assert.match(line, /\bF-02\b/);
    assert.deepEqual(more, []);
    assert.match(refusal(run(['set', 'M-001', 'done'], root)).head, /^finding-row: .*\bF-02\b/);
    assert.match(read(root, WS_SPEC), /\nstatus: building\n/);
  });
}

const SAME: Record<string, Block> = {
  'the file at another line and another bug class': { ...PATH_READ, location: 'src/serve.ts:9', 'bug class': 'path-escape' },
  'the file with no line, after another one': { ...PATH_READ, location: 'src/other.ts:1, src/serve.ts', 'bug class': 'path-escape' },
  'another file and the bug class': { ...PATH_READ, location: 'src/other.ts:1' },
};
for (const [what, of] of Object.entries(SAME)) {
  test(`M-048.AC-07: a row with ${what} is the row of the saved finding`, () => {
    const root = withRow(of);
    assert.deepEqual(lines(root), []);
    assert.equal(run(['set', 'M-001', 'done'], root).status, 0);
  });
}
