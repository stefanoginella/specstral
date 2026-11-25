import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageCount, pageOf } from '../src/store/page.ts';

test('pageCount counts a partial last page', () => {
  assert.equal(pageCount(41), 3);
});

test('pageOf returns the bookmarks of one page', () => {
  assert.deepEqual(pageOf(['a', 'b', 'c'], 2, 2), ['c']);
});
