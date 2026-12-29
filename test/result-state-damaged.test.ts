import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, addResult, read, refusal, review, reviewProject, saved, tree, write } from './helpers.ts';

// A cloned repo can track a crafted state.json (the risk of M-048.AC-09,
// .specstral/architecture/review-results.md ## Files).

test('M-048.AC-09: a state.json whose finding ID is a path is refused, and nothing is written outside the results folder', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const state = `${RESULTS}/M-001/state.json`;
  // The next report of the same finding writes the file that its ID names. The folder "..." makes
  // the path of the temporary file valid too.
  write(root, state, read(root, state).replace('"F-01"', '"../../../../outside"'));
  mkdirSync(join(root, RESULTS, 'M-001/...'));
  const before = tree(join(root, '.specstral'));
  const result = addResult(root, SECURITY, review([EMPTY_TITLE]));
  assert.equal(existsSync(join(root, 'outside.md')), false, 'a file was written outside the results folder');
  assert.match(refusal(result).head, /^result-files: \.specstral\/\.local\/results\/M-001\/state\.json is damaged: /);
  assert.deepEqual(tree(join(root, '.specstral')), before);
});
