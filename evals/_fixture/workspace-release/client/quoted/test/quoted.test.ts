import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total } from '../src/tally.ts';

test('total reads an amount in double quotes', () => {
  assert.equal(total('date,amount\n2026-01-02,"1250"\n2026-01-03,-250\n'), 1000);
});
