import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { RESULTS, VERIFY, checkResult, listed, reviewProject, saved, tree } from './helpers.ts';

// A private key block with a header line in a check line: the first colon with a space after it stands inside the
// block (M-050.AC-05, M-050 F-10, .specstral/architecture/review-results.md ## Files: "a private key block as a whole").

// An invented key body, joined from parts so that no line holds it whole.
const BODY = ['CNRYkeyBody', 'PartOne7Zq', 'PartTwo8Wv'].join('');
const block = (label: string, header: string) =>
  [`-----BEGIN ${label}-----`, ...(header ? [header] : []), BODY, `-----END ${label}-----`].join('\n    ');

for (const [label, header] of [
  ['PGP PRIVATE KEY BLOCK', 'Version: GnuPG v2'],
  ['RSA PRIVATE KEY', 'Proc-Type: 4,ENCRYPTED'],
] as const) {
  test(`M-050.AC-05: a ${label} with the header "${header}" in a check line is [redacted] as a whole`, () => {
    const root = reviewProject();
    saved(root, VERIFY, checkResult({ fail: `npm run sign printed ${block(label, header)}`, result: 'fail' }));
    const outputs = { ...tree(join(root, RESULTS)), 'result list': listed(root, 'verify-1').join('\n') };
    const leaks = Object.entries(outputs).filter(([, text]) => text.includes(BODY)).map(([name]) => name);
    assert.deepEqual(leaks, []);
  });
}

test('M-050.AC-05: the same key block after the colon of a check line is [redacted] as a whole', () => {
  const root = reviewProject();
  saved(root, VERIFY, checkResult({ fail: `npm run sign: printed ${block('RSA PRIVATE KEY', 'Proc-Type: 4,ENCRYPTED')}`, result: 'fail' }));
  const outputs = { ...tree(join(root, RESULTS)), 'result list': listed(root, 'verify-1').join('\n') };
  assert.deepEqual(Object.entries(outputs).filter(([, text]) => text.includes(BODY)).map(([name]) => name), []);
});
