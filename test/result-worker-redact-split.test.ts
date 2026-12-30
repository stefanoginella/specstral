import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { BUILD, RESULTS, buildResult, read, reviewProject, saved, tree } from './helpers.ts';

// A credential whose name and value the form of a result separates: at the colon after the name of a check, or at a
// wrapped line (M-050.AC-05, .specstral/architecture/worker-results.md ## Files and state).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');

// The text of the file and of the state after a save, neither with a part of the value.
function stored(result: string): { file: string; state: string } {
  const root = reviewProject();
  saved(root, BUILD, result);
  for (const [path, text] of Object.entries(tree(join(root, RESULTS)))) {
    for (let i = 0; i + 6 <= VALUE.length; i++) assert.equal(text.includes(VALUE.slice(i, i + 6)), false, `${path} holds a part of the value`);
  }
  return { file: read(root, `${RESULTS}/M-001/implementer-build-1.md`), state: read(root, `${RESULTS}/M-001/state.json`) };
}

test('M-050.AC-05: a credential on both sides of the colon of a check line is [redacted], and the rest of the line stays', () => {
  for (const [check, name] of [
    [`npm run smoke with password: ${VALUE} gives 401`, 'npm run smoke with password'],
    [`npm run smoke --token=${VALUE}: gives 401`, 'npm run smoke --token=[redacted]'],
    [`npm run smoke with password="two: ${VALUE}" gives 401`, 'npm run smoke with [redacted]'],
  ] as const) {
    const { state } = stored(buildResult({ fail: check }));
    const { results } = JSON.parse(state) as { results: { work: { entries: { kind: string; name: string; text: string }[] } }[] };
    const fail = results[0]!.work.entries.find((e) => e.kind === 'fail')!;
    assert.equal(fail.name, name);
    assert.match(fail.text, /gives 401$/);
  }
});

test('M-050.AC-05: a credential whose value stands on the wrapped line below its name is [redacted], and the lines around it stay', () => {
  for (const [name, value] of [['DB_PASSWORD:', VALUE], ['shop login --password', VALUE], ['password = "two words', `${VALUE}"`]] as const) {
    const { file } = stored(buildResult({ open: `AC-02: the shop refuses ${name}\n    ${value}\n    and stays red` }));
    assert.ok(file.includes(`the shop refuses ${name}\n    [redacted]`), file);
    assert.ok(file.includes('\n    and stays red\n'), file);
  }
});
