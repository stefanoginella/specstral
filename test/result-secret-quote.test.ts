import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, addResult, commitAll, listed, read, refusal, review, reviewProject, saved, write } from './helpers.ts';

// A wrong quote of a file that the CLI knows as a secret one can be a line of it (M-048.AC-06, M-048 F-23,
// .specstral/architecture/review-results.md ## Quotes).

// An invented value with a `"` and a space, in a form that no credential pattern knows.
const LINE = 'invented "part one" and-part-two';

for (const location of ['config/app.key:1', 'config/app.key']) {
  test(`M-048.AC-06: a wrong quote of a secret file is stored as [redacted], in the quote and in each text: ${location}`, () => {
    const root = reviewProject();
    write(root, 'config/app.key', `${LINE}\n`);
    commitAll(root, 'chore: add the app settings');
    const input = review([{ ...EMPTY_TITLE, location, quote: LINE, 'bug class': 'secret-in-file', description: `git tracks ${LINE}`, rationale: `config/app.key:1 "${LINE}" is tracked, and src/store.ts:6 "String(title)" is not` }]);
    refusal(addResult(root, CORRECTNESS, input));
    assert.equal(saved(root, CORRECTNESS, input), 'saved: F-01');
    const text = read(root, `${RESULTS}/M-001/F-01.md`);
    for (const out of [text, read(root, `${RESULTS}/M-001/state.json`), listed(root).join('\n')]) assert.doesNotMatch(out, /invented|part one|part-two/);
    assert.match(text, /\n- quote: \[redacted\]\n/);
    assert.ok(text.includes('config/app.key:1 "[redacted]" [quote not found] is tracked, and src/store.ts:6 "String(title)" is not'), text);
  });
}

test('M-048.AC-06: a wrong quote of a secret file in an answer is stored as [redacted]', () => {
  const root = reviewProject();
  const args = ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'];
  const input = review([]).replace('No findings.', `F-01: open: config/app.key:1 "${LINE}" is still there`);
  refusal(addResult(root, args, input));
  saved(root, args, input);
  assert.ok(listed(root, 'review-2').includes('answer: F-01 | open: config/app.key:1 "[redacted]" [quote not found] is still there'));
});
