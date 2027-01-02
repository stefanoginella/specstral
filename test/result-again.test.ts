import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, findingRow, kind, listed, read, review, reviewProject, reviewRecord, saved, write, type Block } from './helpers.ts';

// A finding that comes back keeps its number (M-048.AC-04, D-05,
// .specstral/architecture/review-results.md ## Numbers and findings that come back).

const SECOND: Block = { ...EMPTY_TITLE, description: 'the title is optional but not checked', rationale: 'a call with one argument saves the word' };
const STEP2 = ['M-001', 'review-2', 'reviewer', 'combined'];

const severity = (root: string, id: string, step = 'review-1') => kind(listed(root, step), 'finding').find((l) => l.startsWith(`finding: ${id} `))?.split(' | ')[1];

test('M-048.AC-04: a finding that another reviewer saved gets no new number, its file holds both texts, and it has the higher severity', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  assert.equal(saved(root, SECURITY, review([{ ...SECOND, severity: 'High' }])), 'again: F-01');
  const text = read(root, `${RESULTS}/M-001/F-01.md`);
  for (const part of [EMPTY_TITLE.description!, 'add() passes the title unchecked', SECOND.description!, SECOND.rationale!]) assert.ok(text.includes(part), `F-01.md lacks: ${part}`);
  const lines = listed(root);
  assert.equal(kind(lines, 'finding').length, 1);
  assert.deepEqual(kind(lines, 'again'), ["again: F-01 | reviewer 'security' | High | src/store.ts:6 | edge-path: the title is optional but not checked"]);
  assert.equal(severity(root, 'F-01'), 'High');
});

test('M-048.AC-04: a lower severity of the second report does not lower the finding', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, severity: 'High' }]));
  assert.equal(saved(root, SECURITY, review([{ ...SECOND, severity: 'Low' }])), 'again: F-01');
  assert.deepEqual(kind(listed(root), 'again'), ["again: F-01 | reviewer 'security' | High | src/store.ts:6 | edge-path: the title is optional but not checked"]);
  assert.equal(severity(root, 'F-01'), 'High');
});

test('M-048.AC-04: a finding that comes twice in one result gets one number', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE, SECOND])), 'saved: F-01; again: F-01');
  assert.equal(kind(listed(root), 'finding').length, 1);
  assert.ok(read(root, `${RESULTS}/M-001/F-01.md`).includes(SECOND.rationale!));
});

test('M-048.AC-04: a new finding beside one that came back gets the next number', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.equal(saved(root, SECURITY, review([PATH_READ, SECOND])), 'saved: F-02; again: F-01');
});

test('M-048.AC-04: a finding whose line moved and got another indent is the same finding', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const moved = read(root, 'src/store.ts').replace('  items.push(', '      items.push(');
  write(root, 'src/store.ts', `${'// A comment above.\n'.repeat(20)}${moved}`);
  assert.equal(saved(root, STEP2, review([{ ...SECOND, location: 'src/store.ts:26' }])), 'again: F-01');
});

test('M-048.AC-04: a finding whose row says fixed in, or rejected, comes back under its number', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE, PATH_READ]));
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord([findingRow('F-01', 'Medium', 'fixed in 3c4d5e6'), findingRow('F-02', 'High', 'rejected: one user, one process (spec scope)', PATH_READ)])}`);
  assert.equal(saved(root, STEP2, review([SECOND, PATH_READ])), 'again: F-01, F-02');
  assert.deepEqual(kind(listed(root, 'review-2'), 'again'), ["again: F-01 | reviewer 'combined' | Medium | src/store.ts:6 | edge-path: the title is optional but not checked", "again: F-02 | reviewer 'combined' | High | src/serve.ts:5 | injection: a path with ../ reads any file"]);
  assert.deepEqual(kind(listed(root, 'review-2'), 'finding'), []);
});

test('M-048.AC-04: the same line text at two places of a file gives two findings', () => {
  const root = reviewProject();
  write(root, 'src/twice.ts', ['save(title);', ...Array.from({ length: 12 }, (_, i) => `step(${i});`), 'save(title);', ''].join('\n'));
  const at = (line: number): Block => ({ ...SECOND, location: `src/twice.ts:${line}`, quote: 'save(title)' });
  assert.equal(saved(root, CORRECTNESS, review([at(1), at(14)])), 'saved: F-01, F-02');
});

test('M-048.AC-04: the same line with another bug class gives two findings', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE, { ...SECOND, 'bug class': 'missing-check' }])), 'saved: F-01, F-02');
});
