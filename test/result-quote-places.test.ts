import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, commitAll, kind, listed, read, refusal, review, reviewProject, saved, vote, write } from './helpers.ts';

// Which texts of a result are checked for wrong quotes, and what is a citation there (M-048.AC-03,
// .specstral/architecture/review-results.md ## Quotes).

test('M-048.AC-03: a wrong quote in the description and the threat model is refused, then marked', () => {
  const root = reviewProject();
  const input = review([{ ...PATH_READ, description: 'src/serve.ts:4 "nope" reads any file', 'threat model': 'a web page; src/serve.ts:5 "never"; none' }]);
  assert.deepEqual(refusal(addResult(root, SECURITY, input)).problems, ['block 1, description: quote not found: src/serve.ts:4', 'block 1, threat model: quote not found: src/serve.ts:5']);
  assert.equal(saved(root, SECURITY, input), 'saved: F-01');
  const text = read(root, `${RESULTS}/M-001/F-01.md`);
  for (const part of ['src/serve.ts:4 "nope" [quote not found] reads', 'src/serve.ts:5 "never" [quote not found]; none']) assert.ok(text.includes(part), text);
  assert.match(kind(listed(root), 'finding')[0]!, / \| wrong citation: src\/serve\.ts:4, src\/serve\.ts:5$/);
});

test('M-048.AC-03: a wrong quote in the trigger of a vote is refused at every try', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const input = vote({ verdict: 'plausible', trigger: 'src/store.ts:6 "nope" gives "undefined"' });
  for (let i = 0; i < 2; i++) assert.deepEqual(refusal(addResult(root, TRACE, input)).problems, ['vote, trigger: quote not found: src/store.ts:6']);
});

test('M-048.AC-03: localhost with a port before a quoted text is no citation', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.equal(saved(root, TRACE, vote({ evidence: 'GET localhost:3000 "undefined" comes back; src/store.ts:6 "String(title)"' })), 'saved: F-01 trace confirmed');
});

test('M-048.AC-03: a location that starts at line 0 is a quote that is not found', () => {
  const root = reviewProject();
  write(root, 'src/tiny.ts', 'let  a = 1;');
  commitAll(root);
  const { head, problems } = refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location: 'src/tiny.ts:0-1', quote: 'let a = 1;' }])));
  assert.equal(head, 'result-quote: 1 quote not found, nothing saved:');
  assert.deepEqual(problems, ['block 1, location: quote not found: src/tiny.ts:0-1']);
});
