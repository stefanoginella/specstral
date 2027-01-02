import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, addResult, kind, listed, review, reviewProject, saved, tree } from './helpers.ts';

// The usual forms of a credential in the text of an agent (M-048.AC-06, M-048 F-22, F-31,
// .specstral/architecture/review-results.md ## Files).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');
const FORMS: Record<string, string> = {
  'a closed quoted assignment (control)': `const password = "${VALUE}";`,
  'a connection string with a user (control)': `postgres://user:${VALUE}@db/0`,
  'an env assignment': `DB_PASSWORD=${VALUE}`,
  'a name in upper case with a value of letters': `DB_PASSWORD=${VALUE.replace(/\d/g, 'x')}`,
  'a YAML value': `password: ${VALUE}`,
  'a Bearer header': `Authorization: Bearer ${VALUE}`,
  'a cut quote': `const password = "${VALUE}`,
  'an assignment in backticks': `const password = \`${VALUE}\``,
  'escaped quotes': `\\"password\\": \\"${VALUE}\\"`,
  'a connection string with no user': `redis://:${VALUE}@db/0`,
};

test('M-048.AC-06: each usual form of a credential is [redacted] in the files and the list', () => {
  const root = reviewProject();
  const entries = Object.entries(FORMS);
  const at = (form: string, i: number) => ({ ...PATH_READ, 'bug class': `class-${i}`, description: `the source holds ${form} in clear text` });
  saved(root, SECURITY, review(entries.map(([, form], i) => at(form, i))));
  const findings = kind(listed(root), 'finding');
  assert.deepEqual(entries.filter((_, i) => !findings[i]!.includes('[redacted]') || findings[i]!.includes(VALUE)).map(([name]) => name), []);
  assert.deepEqual(Object.entries(tree(join(root, RESULTS))).filter(([, text]) => text.includes(VALUE)).map(([path]) => path), []);
});

test('M-048.AC-06: code and places beside a credential name stay readable', () => {
  const root = reviewProject();
  const texts = ['password: string', 'token: undefined', 'const token = readToken2(config)', 'const API_KEY = process.env.API_KEY_2', 'the token: src/config.ts:31 is public', 'the DB_PASSWORD: src/config.ts:31 is public', 'if (token === expected2) return', 'a Bearer authentication header'];
  saved(root, CORRECTNESS, review(texts.map((text, i) => ({ ...EMPTY_TITLE, 'bug class': `class-${i}`, description: text }))));
  assert.deepEqual(kind(listed(root), 'finding').map((l) => l.slice(l.indexOf(': ', l.indexOf('class-')) + 2)), texts);
});

test('M-048.AC-06: many starts of a private key with no end cost no quadratic time', () => {
  const root = reviewProject();
  const start = Date.now();
  const result = addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, rationale: ['-----BEGIN', ' PRIVATE KEY----- x '].join('').repeat(200_000) }]));
  assert.equal(result.status, 0, result.stderr);
  assert.ok(Date.now() - start < 15_000, `${Date.now() - start} ms`);
});
