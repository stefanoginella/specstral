import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, buildResult, kind, listed, reviewProject, saved } from './helpers.ts';

// A hidden value can be longer than the text in its place. The name of a check stays at 250 characters, because a
// saved state with a longer one is damaged (M-050.AC-05, M-050 F-13).
test('M-050.AC-05: a name of 250 characters that gets longer when a token in it is hidden is saved, and the list opens', () => {
  const root = reviewProject();
  const name = `npm run smoke --token=${['kq7m', '2xw9'].join('')} with `.padEnd(250, 'x');
  saved(root, BUILD, buildResult({ fail: `${name}: no answer` }));
  const [line = ''] = kind(listed(root, 'build-1'), 'fail');
  assert.match(line, /^fail: npm run smoke --token=\[redacted\] with x+… \| no answer$/);
  assert.equal(line.indexOf(' | '), 'fail: '.length + 250);
});
