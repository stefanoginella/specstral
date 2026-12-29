import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, renameSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, TRACE, addResult, kind, listed, read, refusal, review, reviewProject, reviewQuick, run, saved, tempDir, tree, vote, write } from './helpers.ts';

// When `specstral result list` lists nothing, and what it leaves alone (M-048.AC-05,
// .specstral/architecture/review-results.md ## Output of list, ## Files).

const FOLDER = `${RESULTS}/M-001`;
const list = (root: string) => refusal(run(['result', 'list', 'M-001', 'review-1'], root));

test('M-048.AC-05: a step whose only result was refused has no saved result', () => {
  const refusedVote = reviewProject();
  assert.match(refusal(addResult(refusedVote, TRACE, vote())).head, /^result-finding: /);
  assert.equal(existsSync(join(refusedVote, FOLDER)), true);
  const firstTry = reviewProject();
  assert.match(refusal(addResult(firstTry, CORRECTNESS, review([{ ...EMPTY_TITLE, quote: 'no such line' }]))).head, /^result-quote: /);
  assert.equal(existsSync(join(firstTry, FOLDER, 'state.json')), true);
  for (const root of [refusedVote, firstTry]) assert.equal(list(root).head, 'result-step: M-001 has no saved result of the step review-1.');
});

test('M-048.AC-05: result list refuses a state file that is damaged or has another version, and names it', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const state = `${FOLDER}/state.json`;
  const good = read(root, state);
  for (const [text, says] of [['{', 'is damaged: '], [good.replace('"version": 1', '"version": 2'), 'has the version 2, ']] as const) {
    write(root, state, text);
    assert.ok(list(root).head.startsWith(`result-files: ${state} ${says}`), list(root).head);
  }
});

for (const path of ['.specstral/.local', RESULTS, FOLDER]) {
  test(`M-048.AC-09: result list shows no result from outside the project, when ${path} is a symlink`, () => {
    const root = reviewProject();
    saved(root, CORRECTNESS, review([EMPTY_TITLE]));
    const outside = join(tempDir(), 'outside');
    renameSync(join(root, path), outside);
    symlinkSync(outside, join(root, path), 'dir');
    assert.match(list(root).head, /^result-folder: /);
  });
}

test('M-048.AC-05: result list takes a done unit, waits for no lock, and changes no file', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, severity: 'Low' }]));
  assert.equal(run(['set', 'Q-001', 'done'], root).status, 0);
  mkdirSync(join(root, RESULTS, 'Q-001/.lock'));
  const before = tree(join(root, '.specstral'));
  assert.equal(kind(listed(root, 'review-1', 'Q-001'), 'finding').length, 1);
  assert.deepEqual(tree(join(root, '.specstral')), before);
});
