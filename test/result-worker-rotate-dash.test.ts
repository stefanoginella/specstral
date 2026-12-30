import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_READ, BUILD, CHECKED, CORRECTNESS, TESTS, TRACE, buildResult, defect, kind, listed, review, reviewProject, saved, testsResult, vote, workCommit } from './helpers.ts';

// A `rotate:` line with a `- ` before it, as each field name of these forms can have, also in the forms of a reviewer
// and a verifier (M-050 F-08, .specstral/architecture/worker-results.md ## Forms).

const ROTATE = 'rotate: SHOP_TOKEN (seen in src/a.ts:3)';

test('M-050.AC-04: a "- rotate:" line below a list of entries is a rotate: line, and no entry of that list', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult({ extras: `\n  - one idea\n  - ${ROTATE}` }));
  const lines = listed(root, 'build-1');
  assert.deepEqual(kind(lines, 'rotate'), [ROTATE]);
  assert.deepEqual(kind(lines, 'suggestion'), ['suggestion: one idea']);
});

test('M-050.AC-04: a "- rotate:" line below a text beside the last field name is a rotate: line, and no part of that text', () => {
  const root = reviewProject();
  saved(root, BUILD, `${buildResult({ extras: 'one idea' })}- ${ROTATE}\n`);
  const lines = listed(root, 'build-1');
  assert.deepEqual(kind(lines, 'rotate'), [ROTATE]);
  assert.deepEqual(kind(lines, 'suggestion'), ['suggestion: one idea']);
});

test('M-050.AC-04: a "- rotate:" line after a last field with the value none is a rotate: line', () => {
  const root = reviewProject();
  saved(root, TESTS, `${testsResult(workCommit(root))}- ${ROTATE}\n`);
  assert.deepEqual(kind(listed(root, 'tests-1'), 'rotate'), [ROTATE]);
});

test('M-050.AC-04: a "- rotate:" line of a reviewer and of a verifier is a rotate: line, also below a text of a field', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1')], [CHECKED, ALL_READ, `- ${ROTATE}`]));
  assert.deepEqual(kind(listed(root), 'rotate'), [ROTATE]);
  saved(root, TRACE, `${vote()}- ${ROTATE.replace('SHOP_TOKEN', 'MAIL_TOKEN')}\n`);
  assert.deepEqual(kind(listed(root), 'rotate'), [ROTATE, ROTATE.replace('SHOP_TOKEN', 'MAIL_TOKEN')]);
});
