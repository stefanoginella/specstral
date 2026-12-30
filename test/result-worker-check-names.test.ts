import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, RESULTS, buildResult, read, reviewProject, saved } from './helpers.ts';

// The field `pass:` of a check line is also a usual name of a password (M-050.AC-05,
// .specstral/architecture/worker-results.md ## Files and state).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');

function files(pass: string[]): { text: string; state: string } {
  const root = reviewProject();
  saved(root, BUILD, buildResult({ pass }));
  return { text: read(root, `${RESULTS}/M-001/implementer-build-1.md`), state: read(root, `${RESULTS}/M-001/state.json`) };
}

test('M-050.AC-05: the name of a passed check stays readable in the file', () => {
  const checks = ['tests/e2e/cart.spec.ts: 3 passed', 'tests/e2e on the local server: 3 passed', '`tests/e2e/i18n.spec.ts`: 3 passed', '"npm run lint": clean', 'npm run test:e2e: 3 passed'];
  const { text } = files(checks);
  assert.ok(text.includes(`\n${checks.map((check) => `pass: ${check}\n`).join('')}`), text);
});

test('M-050.AC-05: a credential in a pass: line is [redacted] in the file and in the state', () => {
  for (const [given, kept] of [
    [`tests/e2e/login.spec.ts --password=${VALUE}: 3 passed`, 'tests/e2e/login.spec.ts --password=[redacted] 3 passed'],
    [`${VALUE}: 3 passed`, '[redacted] 3 passed'],
    // Lines of a config file that an agent pasted.
    [`${VALUE}\n    host: shop.example`, '[redacted]\n    host: shop.example'],
  ] as const) {
    const { text, state } = files([given]);
    assert.ok(text.includes(`\npass: ${kept}\n`), text);
    for (let i = 0; i + 6 <= VALUE.length; i++) assert.equal((text + state).includes(VALUE.slice(i, i + 6)), false, 'a part of the value is readable');
  }
});
