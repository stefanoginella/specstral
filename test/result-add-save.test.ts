import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, findingRow, kind, listed, review, reviewProject, reviewQuick, reviewRecord, runAsync, saved, vote, write } from './helpers.ts';

// `specstral result add` saves the result of one agent and gives its findings their numbers
// (M-048.AC-01, .specstral/architecture/review-results.md ## Output of add, ## Numbers and findings that come back).

function record(root: string, rows: string[], blockers: string[] = []): void {
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord(rows, blockers)}`);
}

test('M-048.AC-01: result add saves each finding of a reviewer and prints their IDs in one line', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE, PATH_READ])), 'saved: F-01, F-02');
  assert.equal(existsSync(join(root, RESULTS, 'M-001/F-01.md')), true);
  assert.equal(existsSync(join(root, RESULTS, 'M-001/F-02.md')), true);
});

test('M-048.AC-01: a result with no findings is saved too, so the list names its agent', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([])), 'saved: no findings');
  const lines = listed(root);
  assert.deepEqual(kind(lines, 'finding'), []);
  assert.equal(kind(lines, 'agent').length, 1);
  assert.match(kind(lines, 'agent')[0]!, /^agent: reviewer 'correctness' at /);
});

test('M-048.AC-01: the numbers go on after the highest F-## of ## Findings, and of ## Blockers', () => {
  const root = reviewProject();
  record(root, [findingRow('F-07', 'Medium'), findingRow('F-02', 'Low', 'listed')]);
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-08');
  record(root, [findingRow('F-07', 'Medium')], ['- F-11: a check failed']);
  assert.equal(saved(root, SECURITY, review([PATH_READ])), 'saved: F-12');
});

test('M-048.AC-01: the numbers go on after the saved results, when the record holds a lower F-##', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE, PATH_READ])), 'saved: F-01, F-02');
  record(root, [findingRow('F-01', 'Medium')]);
  assert.equal(saved(root, SECURITY, review([{ ...PATH_READ, 'bug class': 'path-traversal' }])), 'saved: F-03');
});

test('M-048.AC-01: the result of a quick is saved under the ID of the quick, with its own numbers', () => {
  const root = reviewProject();
  reviewQuick(root);
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  assert.equal(saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([PATH_READ])), 'saved: F-01');
  assert.equal(existsSync(join(root, RESULTS, 'Q-001/F-01.md')), true);
});

test('M-048.AC-01: the line of a vote names the finding, the method of the command line, and the verdict', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.equal(saved(root, TRACE, vote()), 'saved: F-01 trace confirmed');
  assert.equal(saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'spec'], vote({ method: '3 spec', verdict: 'refuted' })), 'saved: F-01 spec refuted');
  assert.equal(saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'any'], vote({ verdict: 'plausible', trigger: 'add with no title → "undefined" is saved' })), 'saved: F-01 any plausible');
});

test('M-048.AC-01: a re-review with only its answers is saved, with no "No findings." line', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const answers = ['F-01: closed: npm test passed after the fix', 'Checked: combined; src/store.ts; npm test', 'Files not read: none', ''].join('\n');
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], answers), 'saved: no findings');
  assert.deepEqual(kind(listed(root, 'review-2'), 'answer'), ['answer: F-01 | closed: npm test passed after the fix']);
});

test('M-048.AC-01: 8 agents that save at the same time get 16 numbers with none twice, and each finding is there', async () => {
  const root = reviewProject();
  const lenses = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality', 'performance', 'UI/a11y', 'data/API contract'];
  const blocks = (i: number) => [0, 1].map((n) => ({ ...EMPTY_TITLE, 'bug class': `class-${i}-${n}`, description: `defect ${n} of agent ${i}` }));
  const results = await Promise.all(lenses.map((lens, i) => runAsync(['result', 'add', 'M-001', 'review-1', 'reviewer', lens], root, review(blocks(i)))));
  const given = new Map<string, string>();
  for (const [i, r] of results.entries()) {
    assert.equal(r.status, 0, r.stderr);
    const ids = /^saved: (F-\d{2}), (F-\d{2})\n$/.exec(r.stdout);
    assert.ok(ids, r.stdout);
    given.set(ids[1]!, `class-${i}-0: defect 0 of agent ${i}`).set(ids[2]!, `class-${i}-1: defect 1 of agent ${i}`);
  }
  assert.deepEqual([...given.keys()].sort(), Array.from({ length: 16 }, (_, i) => `F-${String(i + 1).padStart(2, '0')}`));
  const lines = listed(root);
  assert.equal(kind(lines, 'agent').length, 8);
  const texts = kind(lines, 'finding').map((l) => [l.slice(9, 13), l.split(' | ').at(-1)!] as const);
  assert.deepEqual(new Map(texts.sort()), new Map([...given].sort()));
});

test('M-048.AC-01: an ID that is not building is refused, so no result is saved that check cannot compare', () => {
  const root = reviewProject();
  write(root, '.specstral/quick/Q-002-later.md', '---\nid: Q-002\ntitle: later\ntype: docs\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nLater.\n');
  const result = addResult(root, ['Q-002', 'review-1', 'reviewer', 'combined'], review([EMPTY_TITLE]));
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.equal(existsSync(join(root, RESULTS, 'Q-002')), false);
});
