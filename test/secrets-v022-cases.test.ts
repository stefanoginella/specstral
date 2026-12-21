import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-035.AC-02 (review F-05): the cases of the v0.22.0 - Secrets: line that the phrase list of
// test/one-home-lint.test.ts does not name, each in the two secret lines of references/start.md.

const start = readFileSync(join(ROOT, 'plugin/references/start.md'), 'utf8').replaceAll('\r\n', '\n').split('\n');
const line = (label: string) => start.find((l) => l.startsWith(`${label} `)) ?? '';

const CASES: Array<[string, string]> = [
  ['the unit ID of a row outside a command', 'with the unit ID of `specstral status`, else `setup`'],
  ['status and handoff', '`status` and `handoff` show it'],
  ['the file of a pasted value', 'write it only to the file the user names'],
  ['the ignore check of a pasted value', '`git check-ignore` shows git ignores it'],
  ['no ignored file named', 'ask for an ignored file'],
  ['no repeat of a pasted value', 'repeat it nowhere else'],
  ['the row of a pasted value', 'and add a `rotate` row'],
  ['an example file value', "an example file's value"],
  ['a seen value that differs from a local default', 'only when a seen value differs from it'],
  ['an unseen value', 'an unseen value gets none'],
  ['no stop', 'the work goes on'],
  ['Specstral cannot scrub', 'Specstral cannot scrub it'],
];

test('M-035.AC-02: the - Secrets: and - Secrets in a session: lines of references/start.md together hold the other cases of the v0.22.0 - Secrets: line', () => {
  const core = line('- Secrets:');
  const session = line('- Secrets in a session:');
  assert.ok(core && session, 'start.md lacks a secret line');
  const both = `${core}\n${session}`;
  const missing = CASES.filter(([, phrase]) => !both.includes(phrase)).map(([kind, phrase]) => `${kind}: ${phrase}`);
  assert.deepEqual(missing, [], 'cases of v0.22.0 in neither line');
});
