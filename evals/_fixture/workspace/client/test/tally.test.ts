import { test } from 'node:test';
import assert from 'node:assert/strict';
import { format, total } from '../src/tally.ts';

test('total sums the amounts in cents and skips the header', () => {
  assert.equal(total('date,amount\n2026-01-02,1250\n2026-01-03,-250\n'), 1000);
});

test('total refuses an amount that is not in cents', () => {
  assert.throws(() => total('date,amount\n2026-01-02,12.50\n'), /not an amount in cents/);
});

test('format prints cents as units with two decimals', () => {
  assert.equal(format(1005), '10.05');
  assert.equal(format(-250), '-2.50');
});
