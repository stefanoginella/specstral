import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERIFY, checkResult, kind, listed, reviewProject, saved } from './helpers.ts';

// A passed session check keeps its line also when its name has the full AC ID or two ACs: after `pass:`, such a name is
// no password (M-050.AC-04, M-050 F-05).
for (const name of ['AC-04 session check', 'M-001.AC-03 session check', 'AC-03/AC-04 session check', 'M-001.AC-03, M-001.AC-04 session check']) {
  test(`M-050.AC-04: the passed check "${name}" has its line in the list`, () => {
    const root = reviewProject();
    saved(root, VERIFY, checkResult({ pass: ['npm test: 9 passed', `${name}: npm run demo -- list: 5 bookmarks listed`] }));
    assert.deepEqual(kind(listed(root, 'verify-1'), 'pass'), [`pass: ${name} | npm run demo -- list: 5 bookmarks listed`]);
  });
}
