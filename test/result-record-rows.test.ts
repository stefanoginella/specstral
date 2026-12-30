import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, PATH_READ, SECURITY, addResult, findingRow, listed, refusal, review, reviewProject, reviewRecord, run, saved, write } from './helpers.ts';

// How the rows and the numbers of the record are read (M-048.AC-01, M-048.AC-07, M-048 F-12, F-13, F-17,
// .specstral/architecture/review-results.md ## Numbers and findings that come back).

const MARKED = findingRow('F-01', 'Medium').replace('an invented defect', 'a left `<!--` stays');

function record(root: string, rows: string[], blockers: string[] = []): void {
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord(rows, blockers)}`);
}
const missing = (root: string) => run(['check', 'M-001'], root).stdout.split('\n').filter((l) => / finding-row: /.test(l));

test('M-048.AC-01: a `<!--` in the text of a row or of a blocker does not hide the later ones from the next number', () => {
  const rows = reviewProject();
  record(rows, [MARKED, findingRow('F-02', 'Medium'), findingRow('F-03', 'Medium')]);
  assert.equal(saved(rows, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-04');
  const blockers = reviewProject();
  record(blockers, [], ['- F-01: a left `<!--` stays', '- F-05: a missing key']);
  assert.equal(saved(blockers, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-06');
});

test('M-048.AC-01: the same after a saved result, with a row that the session added (a verifier lead)', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  record(root, [MARKED, findingRow('F-02', 'Medium')]);
  assert.equal(saved(root, SECURITY, review([PATH_READ])), 'saved: F-03');
});

test('M-048.AC-07: a `<!--` in the text of a row, or a ### heading above it, does not make check report a row as missing', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE, PATH_READ])), 'saved: F-01, F-02');
  const later = findingRow('F-02', 'High', undefined, PATH_READ);
  record(root, [MARKED, later]);
  assert.deepEqual(missing(root), []);
  record(root, [findingRow('F-01', 'Medium'), '\n### uat-1\n', later]);
  assert.deepEqual(missing(root), []);
});

test('M-048.AC-07: a row in a comment of the record is no row, and a row after the comment is one', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const comment = [findingRow('F-07', 'Low'), '<!-- an example:', findingRow('F-01', 'Medium'), '-->'];
  record(root, comment);
  assert.equal(missing(root).length, 1);
  record(root, [...comment, findingRow('F-01', 'Medium')]);
  assert.deepEqual(missing(root), []);
});

test('M-048.AC-01: a number of more than 6 digits in the record is no finding number', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  record(root, [findingRow('F-01', 'Medium', 'rejected: see F-1234567890 of the tracker'), findingRow('F-1000000', 'Low')]);
  assert.equal(saved(root, SECURITY, review([PATH_READ])), 'saved: F-02');
  assert.ok(listed(root).some((l) => l.startsWith('finding: F-01 ')));
  assert.equal(addResult(root, ['M-001', 'review-1', 'verifier', 'F-1000000', 'trace'], '').status, 2);
});

test('M-048.AC-01: result add refuses and saves nothing, when no finding number is left', () => {
  const root = reviewProject();
  record(root, [findingRow('F-999998', 'Low')]);
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-999999');
  assert.match(refusal(addResult(root, SECURITY, review([PATH_READ]))).head, /^result-files: no finding number is left after F-999999\b/);
  assert.equal(listed(root).filter((l) => l.startsWith('finding: ')).length, 1);
});
