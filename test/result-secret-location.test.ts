import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, addResult, commitAll, kind, listed, refusal, review, reviewProject, saved, tree, write } from './helpers.ts';

// The two places where a secret meets the quote of a finding: a file that is cited with no line
// (M-048.AC-03, M-048 F-95), and a line that holds a value (M-048.AC-06, M-048 F-96),
// .specstral/architecture/secrets.md ## Review.

test('M-048.AC-03: a finding with no line is refused, when its file is no secret one, also with the quote "secret file"', () => {
  const root = reviewProject();
  for (const quote of ['secret file', 'String(title)']) {
    const { head, problems } = refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location: 'src/store.ts', quote }])));
    assert.equal(head, 'result-quote: 1 quote not found, nothing saved:');
    assert.deepEqual(problems, ['block 1, location: quote not found: src/store.ts']);
    assert.equal(Object.keys(tree(join(root, RESULTS))).some((path) => path.includes('F-01')), false);
    // A saved result ends the count, so the next quote is a first try too.
    saved(root, CORRECTNESS, review([]));
  }
});

// An invented value, joined from parts so that no line holds a whole one.
const CANARY = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');

test('M-048.AC-06: a credential in the quote of a finding and in a rotate: line is [redacted], and the quote is still found', () => {
  const root = reviewProject();
  const line = `const key = '${CANARY}';`;
  write(root, 'src/key.ts', `${line}\n`);
  commitAll(root);
  const input = `${review([{ ...PATH_READ, location: 'src/key.ts:1', quote: line }], [CHECKED, ALL_READ])}rotate: ${CANARY} (seen in src/key.ts:1)\n`;
  assert.equal(saved(root, SECURITY, input), 'saved: F-01');
  const files = tree(join(root, RESULTS));
  const list = listed(root);
  for (const [path, text] of [...Object.entries(files), ['the list', list.join('\n')] as const]) assert.equal(text.includes(CANARY), false, `${path} holds the value`);
  assert.match(files['M-001/F-01.md']!, /\bquote: [^\n]*\[redacted\]/);
  assert.deepEqual(kind(list, 'rotate'), ['rotate: [redacted] (seen in src/key.ts:1)']);
  assert.doesNotMatch(kind(list, 'finding').join('\n'), /rejected/);
});
