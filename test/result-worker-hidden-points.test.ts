import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, TESTS, VERIFY, buildResult, checkResult, kind, listed, refusedForm, saved, seededResults, testsResult, workCommit } from './helpers.ts';

// `specstral result add` refuses an entry that hides a failed check or a commit, or that shows a point that is none
// (M-050.AC-02, M-050 D-10, .specstral/architecture/worker-results.md ## Refusals).

const sameName = (n: number, first = 1) => `fail, entry ${n}: has the same name of the check as entry ${first}`;

// One row of ## Findings would cover both of them at the close (M-050 F-30).
test('M-050.AC-02: two failed checks with the same name are refused, and the line names both entries', () => {
  const root = seededResults();
  const fail = ['DoD: README documents each command: no list section', 'DoD: the changelog names the change: no line'];
  refusedForm(root, VERIFY, checkResult({ fail, result: 'fail' }), [sameName(2)]);
  refusedForm(root, BUILD, buildResult({ fail }), [sameName(2)]);
  refusedForm(root, VERIFY, checkResult({ fail: ['npm test: 1 failing', 'npm run lint: 2 errors', 'npm run lint: 1 warning', 'npm run lint: no config'], result: 'fail' }), [sameName(3, 2), sameName(4, 2)]);
});

test('M-050.AC-02: failed checks with different names, and one name in a failed and in a passed check, are saved', () => {
  const root = seededResults();
  const result = checkResult({ pass: ['npm test: 9 passed', 'npm test: 9 passed again'], fail: ['npm test: 1 failing', 'npm run test: 1 failing', 'npm run test:unit: 1 failing'], result: 'fail' });
  assert.equal(saved(root, VERIFY, result), 'saved: checker verify-1, failed: 3, open: 0, to ask: 0');
});

// Both commits are in the history of the branch, so only the form is wrong (M-050 F-06).
test('M-050.AC-02: an entry that names a second commit is refused', () => {
  const root = seededResults();
  const first = workCommit(root).slice(0, 8);
  const second = workCommit(root, 'feat(cli): add the list').slice(0, 8);
  const problem = (n: number) => `commits, entry ${n}: names more than one commit`;
  const forms = {
    'after a comma': `${first} feat: a, ${second} feat: b`,
    'after a comma, right after the first one': `${first}, ${second} feat: a and b`,
    'after a semicolon': `${first} feat: a; ${second} feat: b`,
    'on a dash line below it': `${first} feat: a\n  - ${second} feat: b`,
    'on an indented line below it': `${first} feat: a\n    ${second} feat: b`,
    'as the end of a range': `${first}..${second}`,
    'as the end of a range with three dots': `${first}...${second} feat: a and b`,
  };
  for (const [name, commits] of Object.entries(forms)) {
    try {
      refusedForm(root, BUILD, buildResult({ commits }), [problem(1)]);
    } catch (error) {
      assert.fail(`${name}: ${(error as Error).message}`);
    }
  }
  refusedForm(root, BUILD, buildResult({ commits: `\n  - ${first} feat: a\n  - ${second} feat: b, ${first} feat: a` }), [problem(2)]);
  refusedForm(root, TESTS, testsResult(first, { commit: `${first} test: a, ${second} test: b` }), ['commit: names more than one commit']);
  refusedForm(root, TESTS, testsResult(first, { 'harness commit': `${first}..${second}` }), ['harness commit: names more than one commit']);
});

test('M-050.AC-02: a subject that names another commit, and a second line of the text of a commit, are saved', () => {
  const root = seededResults();
  const hash = workCommit(root).slice(0, 8);
  const subjects = ['Revert "feat: a" (4d5e6f7a)', 'fix: correct what 4d5e6f7a broke, and the list', 'feat: add the cart, the list, and the total\n    (Refs: M-001.AC-01)'];
  assert.equal(saved(root, BUILD, buildResult({ commits: subjects.map((s) => `\n  - ${hash} ${s}`).join('') })), 'saved: implementer build-1, failed: 0, open: 0, to ask: 0');
  assert.deepEqual(kind(listed(root, 'build-1'), 'commit'), subjects.map((s) => `commit: ${hash} ${s.replace(/\n +/, ' ')}`));
});

// Such an entry keeps an item open, or asks the user about nothing (M-050 F-09).
test('M-050.AC-02: "none" with more text is refused in each field that takes a free text', () => {
  const root = seededResults();
  const problem = (field: string, n = 1) => `${field}, entry ${n}: starts with "none": write only none, or the item`;
  for (const field of ['open', 'wrong AC tests', 'major HOW choices', 'live writes', 'red runs', 'not reproduced', 'extras']) refusedForm(root, BUILD, buildResult({ [field]: 'none (no service)' }), [problem(field)]);
  for (const text of ['none, all delivered', 'None: all delivered', 'none\n    all items are delivered', '\n  - none, all delivered']) refusedForm(root, BUILD, buildResult({ open: text }), [problem('open')]);
  refusedForm(root, BUILD, buildResult({ open: ['AC-02: the cart shows no zero', 'none for AC-03'] }), [problem('open', 2)]);
  const commit = workCommit(root);
  for (const field of ['suggested', 'open']) refusedForm(root, TESTS, testsResult(commit, { [field]: 'none, each AC has its test' }), [problem(field)]);
});

test('M-050.AC-02: "none" alone, also with a full stop, and a text that starts with a longer word are saved', () => {
  const root = seededResults();
  assert.equal(saved(root, BUILD, buildResult({ open: 'nonexistent files still give exit code 0', extras: 'None.' })), 'saved: implementer build-1, failed: 0, open: 1, to ask: 0');
});
