import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, addResult, findingRow, kind, listed, refusal, review, reviewProject, reviewRecord, saved, write, type Block } from './helpers.ts';

// The again: line of a report shows its own place, text, and wrong citations, so that another defect
// under the number of an old finding is seen (M-048.AC-05, D-13, M-048 F-10, F-15,
// .specstral/architecture/review-results.md ## Output of list).

const STEP2 = ['M-001', 'review-2', 'reviewer', 'combined'];

test('M-048.AC-05: a new equal line above a rejected finding shows its own place and text on the again: line', () => {
  const root = reviewProject();
  const checked = 'function a(t) {\n  if (!t) return;\n  save(t);\n}\n';
  const at = (line: number, description: string): Block => ({ ...EMPTY_TITLE, location: `src/t.ts:${line}`, quote: 'save(t);', description, rationale: 'no check before the call' });
  write(root, 'src/t.ts', checked);
  assert.equal(saved(root, CORRECTNESS, review([at(3, 'a saves unchecked')])), 'saved: F-01');
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord([findingRow('F-01', 'Medium', 'rejected: a() checks t', at(3, ''))])}`);
  write(root, 'src/t.ts', `function b(t) {\n  save(t);\n}\n${checked}`);
  assert.equal(saved(root, STEP2, review([at(2, 'b saves unchecked')])), 'again: F-01');
  assert.deepEqual(kind(listed(root, 'review-2'), 'again'), ["again: F-01 | reviewer 'combined' | Medium | src/t.ts:2 | edge-path: b saves unchecked"]);
});

test('M-048.AC-05: two reports of a saved finding in one result give one again: line each', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  saved(root, STEP2, review([{ ...EMPTY_TITLE, description: 'the first text' }, { ...EMPTY_TITLE, description: 'the second text' }]));
  assert.deepEqual(kind(listed(root, 'review-2'), 'again'), ['the first text', 'the second text'].map((text) => `again: F-01 | reviewer 'combined' | Medium | src/store.ts:6 | edge-path: ${text}`));
});

test('M-048.AC-05: the again: line of a report with a wrong citation names it, and the one of another report does not', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const wrong = review([{ ...EMPTY_TITLE, description: 'the title is not checked', rationale: 'add() takes src/store.ts:5 "title: number"' }]);
  assert.deepEqual(refusal(addResult(root, STEP2, wrong)).problems, ['block 1, rationale: quote not found: src/store.ts:5']);
  assert.equal(saved(root, STEP2, wrong), 'again: F-01');
  const line = "again: F-01 | reviewer 'combined' | Medium | src/store.ts:6 | edge-path: ";
  assert.deepEqual(kind(listed(root, 'review-2'), 'again'), [`${line}the title is not checked | wrong citation: src/store.ts:5`]);
  saved(root, ['M-001', 'review-3', 'reviewer', 'combined'], review([EMPTY_TITLE]));
  assert.deepEqual(kind(listed(root, 'review-3'), 'again'), [`${line}an empty title is saved as "undefined"`]);
});
