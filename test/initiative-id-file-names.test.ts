import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOT, sh } from './helpers.ts';

// An initiative ID (I-###) as a word of a path, also as i008 or i_008; the lookahead keeps i18n out.
const INITIATIVE_ID_IN_PATH = /(?:^|[/._-])[Ii][-_]?\d{2,}(?![A-Za-z0-9])/;

test('Q-038 F-04: no tracked file outside .specstral/, evals/, and test/golden/ has an initiative ID in its name', () => {
  for (const path of ['test/I-008-lean-prompts.test.ts', 'src/i008_names.ts']) assert.match(path, INITIATIVE_ID_IN_PATH);
  for (const path of ['test/lean-prompts.test.ts', 'src/i18n.ts']) assert.doesNotMatch(path, INITIATIVE_ID_IN_PATH);
  const paths = sh(ROOT, 'ls-files', '-z').split('\0').filter((path) => path !== '');
  assert.ok(paths.includes('test/helpers.ts'), 'git lists no files of this repo');
  assert.deepEqual(paths.filter((path) => !/^(?:\.specstral|evals|test\/golden)\//.test(path) && INITIATIVE_ID_IN_PATH.test(path)), []);
});
