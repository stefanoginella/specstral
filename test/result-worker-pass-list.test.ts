import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, RESULTS, buildResult, checkResult, read, reviewProject, saved } from './helpers.ts';

// A bare value as the name of a passed check, in both forms of the field (M-050.AC-05, M-050 F-07).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');
const parts = Array.from({ length: VALUE.length - 5 }, (_, i) => VALUE.slice(i, i + 6));
const FORMS = { 'beside the field': `${VALUE}: 3 passed`, 'below the field': `\n  - ${VALUE}: 3 passed` };

for (const [form, pass] of Object.entries(FORMS)) {
  for (const agent of ['implementer', 'checker']) {
    test(`M-050.AC-05: ${agent}, a credential in a pass entry ${form} is [redacted] in the file and in the state`, () => {
      const root = reviewProject();
      const [args, input, file] = agent === 'checker'
        ? [['M-001', 'verify-1', 'checker'], checkResult({ pass }), 'checker-verify-1.md'] as const
        : [BUILD, buildResult({ pass }), 'implementer-build-1.md'] as const;
      saved(root, [...args], input);
      for (const name of ['state.json', file]) {
        const text = read(root, `${RESULTS}/M-001/${name}`);
        assert.equal(parts.some((part) => text.includes(part)), false, `${name}: a part of the value is readable`);
      }
    });
  }
}
