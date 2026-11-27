import { test } from 'node:test';
import assert from 'node:assert/strict';
import { average, format } from '../src/tally.ts';

test('average is the mean amount per row, rounded down to the cent', () => {
  assert.equal(format(average('date,amount\n2026-01-02,1000\n2026-01-03,1001\n')), '10.00');
});

test('average of a file with only the header is 0.00', () => {
  assert.equal(format(average('date,amount\n')), '0.00');
});
