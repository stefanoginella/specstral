import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKED, CORRECTNESS, EMPTY_TITLE, kind, listed, review, reviewProject, saved } from './helpers.ts';

// A line of a result that names several things gives one line of the list for each (M-048.AC-05,
// M-048 F-48, .specstral/architecture/review-results.md ## Output of list).

test('M-048.AC-05: result list prints each file that a reviewer did not read, and each rotate: line, on its own line', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, `${review([EMPTY_TITLE], [CHECKED, 'Files not read: src/big.ts, .env (secret file), src/other.ts'])}rotate: SHOP_TOKEN (seen in src/config.ts:3)\nrotate: MAIL_KEY (seen in npm test)\n`);
  const lines = listed(root);
  assert.deepEqual(kind(lines, 'not read'), ['src/big.ts', '.env (secret file)', 'src/other.ts'].map((file) => `not read: ${file} | reviewer 'correctness'`));
  assert.deepEqual(kind(lines, 'rotate'), ['rotate: SHOP_TOKEN (seen in src/config.ts:3)', 'rotate: MAIL_KEY (seen in npm test)']);
});
