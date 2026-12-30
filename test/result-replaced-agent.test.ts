import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, addResult, kind, listed, refusal, review, reviewProject, run, saved } from './helpers.ts';

// The second try with a wrong quote counts per file: an agent that replaces a stopped one gets its own
// refusal (M-048.AC-03, M-048 F-02, .specstral/architecture/review-results.md ## Quotes).

const TITLE = { ...EMPTY_TITLE, quote: 'Number(title)' };
const PATH = { ...PATH_READ, quote: 'Number(url)' };

test('M-048.AC-03: a new agent that replaces a stopped one gets its own first refusal for a wrong quote', () => {
  const root = reviewProject();
  // The first agent is refused once, then stops: the list has no result of it.
  assert.match(refusal(addResult(root, CORRECTNESS, review([TITLE]))).head, /^result-quote: /);
  assert.equal(run(['result', 'list', 'M-001', 'review-1'], root).status, 1);
  // Its replacement has another slip, in its first result.
  const out = addResult(root, CORRECTNESS, review([EMPTY_TITLE, PATH]));
  assert.deepEqual(refusal(out).problems, ['block 2, location: quote not found: src/serve.ts:5']);
});

test('M-048.AC-03: a wrong quote in a file that no refusal named is a first try, and the files of each refusal count', () => {
  const root = reviewProject();
  refusal(addResult(root, CORRECTNESS, review([TITLE])));
  assert.equal(refusal(addResult(root, CORRECTNESS, review([TITLE, PATH]))).problems.length, 2);
  assert.equal(saved(root, CORRECTNESS, review([{ ...TITLE, location: 'src/store.ts:9' }, PATH])), 'saved: F-01, F-02');
  assert.equal(kind(listed(root), 'finding').filter((l) => l.includes('rejected: ')).length, 2);
});
