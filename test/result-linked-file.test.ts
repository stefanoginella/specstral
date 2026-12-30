import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, addResult, refusal, review, reviewProject, reviewQuick, run, saved, tempDir, tree } from './helpers.ts';

// A link inside the results folder of a unit leads no write and no removal out of the project
// (M-048.AC-09, M-048 F-51, .specstral/architecture/review-results.md ## Files).

function linkedFile(root: string, name: string): { outside: string; link: string } {
  const outside = join(tempDir(), 'outside');
  writeFileSync(outside, 'keep\n');
  mkdirSync(join(root, RESULTS, 'M-001'), { recursive: true });
  const link = join(root, RESULTS, 'M-001', name);
  symlinkSync(outside, link);
  return { outside, link };
}

test('M-048.AC-09: result add replaces a linked finding file, and the file outside the project is unchanged', () => {
  const root = reviewProject();
  const { outside, link } = linkedFile(root, 'F-01.md');
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  assert.equal(readFileSync(outside, 'utf8'), 'keep\n');
  assert.equal(lstatSync(link).isFile(), true);
});

test('M-048.AC-09: result add refuses a linked state.json, and the file outside the project is unchanged', () => {
  const root = reviewProject();
  const { outside } = linkedFile(root, 'state.json');
  assert.match(refusal(addResult(root, CORRECTNESS, review([EMPTY_TITLE]))).head, /^result-files: \.specstral\/\.local\/results\/M-001\/state\.json /);
  assert.equal(readFileSync(outside, 'utf8'), 'keep\n');
});

test('M-048.AC-09: set released removes a linked subfolder of the results, and the folder outside the project is unchanged', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, severity: 'Low' }]));
  assert.equal(run(['set', 'Q-001', 'done'], root).status, 0);
  const outside = tempDir();
  writeFileSync(join(outside, 'keep.md'), 'keep\n');
  symlinkSync(outside, join(root, RESULTS, 'Q-001/sub'));
  assert.equal(run(['set', 'Q-001', 'released'], root).status, 0);
  assert.equal(existsSync(join(root, RESULTS, 'Q-001')), false);
  assert.deepEqual(tree(outside), { 'keep.md': 'keep\n' });
});
