import { test } from 'node:test';
import assert from 'node:assert/strict';
import { average } from '../src/tally.ts';

test('average of an export with no rows is 0', () => {
  assert.equal(average('date,amount\n'), 0);
});
