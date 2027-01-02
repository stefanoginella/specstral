import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, CORRECTNESS, RESULTS, SECURITY, TRACE, addResult, buildResult, defect, read, refusal, review, reviewProject, reviewQuick, run, saved, tree, vote, write } from './helpers.ts';

// `specstral result progress <ID>` prints one line on how far the review of a unit is (M-053.AC-05,
// .specstral/architecture/review-lead.md ## Progress).

const STATE = (id = 'M-001') => `${RESULTS}/${id}/state.json`;

// Gives the state file an age, so that the time of the last save is known.
function aged(root: string, seconds: number, id = 'M-001'): void {
  const time = new Date(Date.now() - seconds * 1000);
  utimesSync(join(root, STATE(id)), time, time);
}

// The line of the command, which changes no file.
function progress(root: string, id = 'M-001'): string {
  const before = tree(join(root, '.specstral'));
  const result = run(['result', 'progress', id], root);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /^[^\n]+\n$/, 'one line');
  assert.deepEqual(tree(join(root, '.specstral')), before, 'the command changed a file');
  return result.stdout.trimEnd();
}

const [ONE, TWO, THREE] = ['class-1', 'class-2', 'class-3'].map((name) => defect(name));

test('M-053.AC-05: a unit with no saved result says that nothing is saved yet, and gets no results folder', () => {
  const root = reviewProject();
  assert.equal(progress(root), 'M-001: nothing saved yet');
});

test('M-053.AC-05: a refused quote alone is no saved result', () => {
  const root = reviewProject();
  assert.equal(addResult(root, CORRECTNESS, review([defect('class-1', { quote: 'no such text' })])).status, 1);
  assert.equal(progress(root), 'M-001: nothing saved yet');
});

test('M-053.AC-05: one agent, one finding, and one vote stand in the singular, and none of a kind as 0', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([ONE!]));
  assert.equal(progress(root), 'M-001 review-1: 1 agent saved, 1 finding, 0 votes, last save less than 1 minute ago');
  saved(root, TRACE, vote());
  assert.equal(progress(root), 'M-001 review-1: 1 agent saved, 1 finding, 1 vote, last save less than 1 minute ago');
});

test('M-053.AC-05: the line counts the agents without the verifiers, the findings, and the votes of the newest step only', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([ONE!]));
  saved(root, TRACE, vote());
  const second = (...args: string[]) => ['M-001', 'review-2', ...args];
  // F-01 comes back, so the step saved only two findings first.
  saved(root, second('reviewer', 'correctness'), review([ONE!, TWO!]));
  saved(root, second('reviewer', 'security'), review([THREE!]));
  saved(root, second('merger'), 'No groups.\n');
  for (const id of ['F-02', 'F-03']) saved(root, second('verifier', id, 'trace'), vote());
  saved(root, second('verifier', 'F-02', 'spec'), vote({ method: '3 spec' }));
  aged(root, 12 * 60 + 30);
  assert.equal(progress(root), 'M-001 review-2: 3 agents saved, 2 findings, 3 votes, last save 12 minutes ago');
});

test('M-053.AC-05: the newest step is the one of the last save, also when it is an earlier step or a fix', () => {
  const root = reviewProject();
  saved(root, ['M-001', 'review-2', 'reviewer', 'security'], review([]));
  saved(root, CORRECTNESS, review([ONE!, TWO!]));
  assert.equal(progress(root), 'M-001 review-1: 1 agent saved, 2 findings, 0 votes, last save less than 1 minute ago');
  saved(root, ['M-001', 'fix-1', 'implementer'], buildResult());
  assert.equal(progress(root), 'M-001 fix-1: 1 agent saved, 0 findings, 0 votes, last save less than 1 minute ago');
});

test('M-053.AC-05: the time is in whole minutes, rounded down, also after more than a day', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult());
  // Each age is at least 30 seconds before the next minute, so that a slow run does not reach it.
  for (const [seconds, text] of [[30, 'less than 1 minute'], [65, '1 minute'], [90, '1 minute'], [125, '2 minutes'], [25 * 3600 + 5, '1500 minutes']] as const) {
    aged(root, seconds);
    assert.equal(progress(root), `M-001 build-1: 1 agent saved, 0 findings, 0 votes, last save ${text} ago`);
  }
});

test('M-053.AC-05: a refused quote counts as a save for the time, because the review still works', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([ONE!]));
  aged(root, 40 * 60);
  assert.equal(addResult(root, SECURITY, review([defect('class-2', { quote: 'no such text' })])).status, 1);
  assert.equal(progress(root), 'M-001 review-1: 1 agent saved, 1 finding, 0 votes, last save less than 1 minute ago');
});

test('M-053.AC-05: the command takes a quick, and a unit of any state', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'docs'], review([]));
  assert.equal(run(['set', 'Q-001', 'done'], root).status, 0);
  assert.equal(progress(root, 'Q-001'), 'Q-001 review-1: 1 agent saved, 0 findings, 0 votes, last save less than 1 minute ago');
});

test('M-053.AC-05: a missing, wrong, or extra argument is a usage error', () => {
  const root = reviewProject();
  for (const args of [[], ['I-001'], ['M-001', 'review-1']]) {
    const result = run(['result', 'progress', ...args], root);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: (?!"progress" is no action)/);
  }
});

test('M-053.AC-05: an unknown unit and a damaged state are refused, and the state file stays as it is', () => {
  const root = reviewProject();
  assert.match(refusal(run(['result', 'progress', 'M-009'], root)).head, /^unknown-unit: M-009 /);
  saved(root, BUILD, buildResult());
  write(root, STATE(), '{"version": 1');
  aged(root, 600);
  const time = statSync(join(root, STATE())).mtimeMs;
  assert.ok(refusal(run(['result', 'progress', 'M-001'], root)).head.startsWith(`result-files: ${STATE()} is damaged: `));
  assert.equal(read(root, STATE()), '{"version": 1');
  assert.equal(statSync(join(root, STATE())).mtimeMs, time);
});
