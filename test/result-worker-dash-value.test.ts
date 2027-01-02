import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, RESULTS, buildResult, read, reviewProject, saved } from './helpers.ts';

// A credential on a `- ` line below its name: such a line is a part of the entry (M-050.AC-05, M-050 F-12).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');

for (const [name, given, kept] of [
  ['with no quotes', VALUE, '[redacted]'],
  ['in quotes', `"${VALUE}"`, '"[redacted]"'],
] as const) {
  test(`M-050.AC-05: a value ${name} on a dash line below its name is [redacted] in the file and in the state`, () => {
    const root = reviewProject();
    saved(root, BUILD, buildResult({ open: `AC-02: DB_PASSWORD:\n    - ${given}\n    - and the port` }));
    const file = read(root, `${RESULTS}/M-001/implementer-build-1.md`);
    assert.ok(file.includes(`\nopen: AC-02: DB_PASSWORD:\n    - ${kept}\n    - and the port\n`), file);
    for (let i = 0; i + 6 <= VALUE.length; i++) assert.equal(read(root, `${RESULTS}/M-001/state.json`).includes(VALUE.slice(i, i + 6)), false, 'state.json holds a part of the value');
  });
}
