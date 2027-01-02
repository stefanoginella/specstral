import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isUrl } from '../src/url.ts';

test('isUrl accepts a URL with a scheme, and refuses one without', () => {
  assert.equal(isUrl('https://a.example'), true);
  assert.equal(isUrl('a.example'), false);
});
