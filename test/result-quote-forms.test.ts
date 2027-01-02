import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, TRACE, addResult, read, refusal, review, reviewProject, saved, vote } from './helpers.ts';

// The forms of a citation that agents write (M-048.AC-03, .specstral/architecture/review-results.md
// ## Verb, ## Quotes).

const file = (root: string, id: string) => read(root, `${RESULTS}/M-001/${id}.md`);

test('M-048.AC-03: a line range, a path from ./ or from the root folder, and a quote in backticks name the same line', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location: 'src/store.ts:5-8' }])), 'saved: F-01');
  assert.match(file(root, 'F-01'), /\n- location: src\/store\.ts:6\n/);
  for (const change of [{ location: './src/store.ts:6' }, { location: join(root, 'src/store.ts:6') }, { quote: '`String(title)`' }]) {
    assert.equal(saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, ...change }])), 'again: F-01');
  }
});

test('M-048.AC-03: a wrong or an empty quote after a citation in backticks, or with a range from line 0, is refused', () => {
  const root = reviewProject();
  const rationale = '`src/store.ts:5` "url: number" and src/store.ts:0-3 "no such text" and src/store.ts:6 "" are wrong';
  const { head, problems } = refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, rationale }])));
  assert.equal(head, 'result-quote: 3 quotes not found, nothing saved:');
  assert.deepEqual(problems, ['src/store.ts:5', 'src/store.ts:0-3', 'src/store.ts:6'].map((at) => `block 1, rationale: quote not found: ${at}`));
});

test('M-048.AC-03: a URL with a port, or a time, before a quoted text is no citation', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, rationale: 'http://127.0.0.1:3000 "Not found" came at 10:30 "sharp"' }])), 'saved: F-01');
});

test('M-048.AC-03: the other defect of a vote cites a secret file with no line, and a file that is no secret one is refused', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const other = (path: string) => vote({ 'other defect': `Low ${path} "secret file": git tracks it` });
  assert.deepEqual(refusal(addResult(root, TRACE, other('src/store.ts'))).problems, ['vote, other defect: quote not found: src/store.ts']);
  assert.equal(saved(root, TRACE, other('config/service.key')), 'saved: F-01 trace confirmed');
});
