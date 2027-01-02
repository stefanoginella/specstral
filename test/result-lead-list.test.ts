import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, DOCS, LEAD, RESULTS, buildResult, kind, leadResult, listed, review, reviewProject, saved, sh, type WorkFields } from './helpers.ts';

// The short lines of the result of a review lead in `specstral result list` (M-053.AC-04,
// .specstral/architecture/review-lead.md ## List).

const FOLDER = `${RESULTS}/M-001`;
const at = (root: string) => `at ${sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12)}, later commit: no`;
const ASK = 'F-06: a lock file, or a retry for two writers at once? The file can stay after a crash, and the retry can lose a write';
const stopped = (fields: WorkFields = {}) => leadResult({ result: 'stopped', 'to ask': ASK, ...fields });

test('M-053.AC-04: the list of a step of a review lead has each kind of line, in order', () => {
  const root = reviewProject();
  saved(root, LEAD, `${stopped({
    'skipped lenses': 'UI/a11y: no UI',
    blockers: '\n  - F-04: list prints an unsorted list, open after fix round 2\n  - Agent: verifier (review-1): no result',
    'to ask': `\n  - ${ASK}\n  - AC-02: may the limit be 1 second?`,
    'AC changes': '\n  - D-07: AC-02 also refuses an empty title\n  - D-08: the test of AC-03 checks the exit code',
    'not run': 'npm run e2e: no browser here',
    suggestions: 'a `--json` output for list would help scripts',
    issues: 'issue-1: fixed in 3c4d5e6 (red: 1 failing)',
  })}`);
  assert.deepEqual(listed(root, 'lead-1'), [
    'results: M-001 lead-1',
    `agent: review-lead ${at(root)}`,
    `full text: ${FOLDER}/review-lead-lead-1.md`,
    'result: stopped',
    'issue: issue-1 | fixed in 3c4d5e6 (red: 1 failing)',
    'blocker: F-04: list prints an unsorted list, open after fix round 2',
    'blocker: Agent: verifier (review-1): no result',
    `to ask: ${ASK}`,
    'to ask: AC-02: may the limit be 1 second?',
    'AC change: D-07: AC-02 also refuses an empty title',
    'AC change: D-08: the test of AC-03 checks the exit code',
    'not run: npm run e2e | no browser here',
    'suggestion: a `--json` output for list would help scripts',
    `folder: ${FOLDER}/`,
  ]);
});

test('M-053.AC-04: a result with nothing to say has only the line of its result', () => {
  const root = reviewProject();
  saved(root, DOCS, review([]));
  saved(root, LEAD, leadResult());
  assert.deepEqual(listed(root, 'lead-1'), ['results: M-001 lead-1', `agent: review-lead ${at(root)}`, `full text: ${FOLDER}/review-lead-lead-1.md`, 'result: complete', `folder: ${FOLDER}/`]);
});

test('M-053.AC-04: a point for the user of 900 characters stands in full on one line, also with its options on lines of their own', () => {
  const root = reviewProject();
  const long = `F-06: ${'word '.repeat(180).slice(0, 891)}end`;
  assert.equal(long.length, 900);
  saved(root, LEAD, stopped({ 'to ask': [long, 'two writers at once:\n  - a lock file: it can stay\n  - a retry: it can lose a write'] }));
  const [first, second = '', ...more] = kind(listed(root, 'lead-1'), 'to ask');
  assert.equal(first, `to ask: ${long}`);
  assert.match(second, /^to ask: two writers at once: .*a lock file: it can stay.*a retry: it can lose a write$/);
  assert.deepEqual(more, []);
});

test('M-053.AC-04: each other text of 251 characters is cut to its first 249 and an ellipsis', () => {
  const root = reviewProject();
  const text = (start: string) => `${start}${'word '.repeat(60)}`.slice(0, 248) + 'end';
  const cut = (long: string) => `${long.slice(0, 249)}…`;
  const [blocker, change, plain] = [text('F-04: '), text('D-07: '), text('')];
  assert.equal(plain.length, 251);
  saved(root, LEAD, stopped({ blockers: blocker, 'AC changes': change, 'not run': `npm run e2e: ${plain}`, suggestions: plain, issues: `issue-1: ${plain}` }));
  const lines = listed(root, 'lead-1');
  assert.deepEqual(kind(lines, 'blocker'), [`blocker: ${cut(blocker)}`]);
  assert.deepEqual(kind(lines, 'AC change'), [`AC change: ${cut(change)}`]);
  assert.deepEqual(kind(lines, 'not run'), [`not run: npm run e2e | ${cut(plain)}`]);
  assert.deepEqual(kind(lines, 'suggestion'), [`suggestion: ${cut(plain)}`]);
  assert.deepEqual(kind(lines, 'issue'), [`issue: issue-1 | ${cut(plain)}`]);
});

test('M-053.AC-04: a "|" in a text stands as "\\|", so it adds no field', () => {
  const root = reviewProject();
  saved(root, LEAD, stopped({ blockers: 'F-04: a | b', 'to ask': 'F-06: a | b?', 'not run': 'grep x | wc: 2 | 3 lines' }));
  const lines = listed(root, 'lead-1');
  assert.deepEqual([kind(lines, 'blocker'), kind(lines, 'to ask'), kind(lines, 'not run')], [['blocker: F-04: a \\| b'], ['to ask: F-06: a \\| b?'], ['not run: grep x \\| wc | 2 \\| 3 lines']]);
});

test('M-053.AC-04: the result of a lead changes no line of the other steps', () => {
  const root = reviewProject();
  saved(root, DOCS, review([]));
  saved(root, BUILD, buildResult({ open: 'AC-02: the cart shows no zero' }));
  const before = ['review-1', 'build-1'].map((step) => listed(root, step));
  saved(root, LEAD, stopped());
  assert.deepEqual(['review-1', 'build-1'].map((step) => listed(root, step)), before);
});
