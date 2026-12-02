import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total } from '../src/tally.ts';

test('total reads an amount with a currency code after it', () => {
  assert.equal(total('date,amount\n2026-01-02,1250 EUR\n2026-01-03,-250\n'), 1000);
});
