import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-035 D-02 (review F-02): the close session reads "an unseen value gets none" in the secret lines of start.md,
// so the home of the per-variable row of a newly tracked secret file (references/review.md) states that the
// row holds also for a variable with a local default, as the commit put the value in the branch history.

test('references/review.md gives the row of a newly tracked secret file also for a variable with a local default', () => {
  const review = readFileSync(join(ROOT, 'plugin/references/review.md'), 'utf8').replaceAll('\r\n', '\n');
  const rows = review.split('\n').filter((l) => l.includes('starts to track') && /rotate/.test(l));
  assert.ok(rows.length > 0, 'review.md has no rotate rule for a secret file that the diff starts to track');
  assert.ok(rows.some((l) => /local default/.test(l) && /history/.test(l)), 'the row rule does not cover a variable with a local default, by the history');
});
