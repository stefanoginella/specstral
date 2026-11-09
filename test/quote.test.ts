import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, project, write, sh, commitAll } from './helpers.ts';

// 20 numbered lines; line 10 holds the shell characters a grep quote would break on.
const SOURCE = Array.from({ length: 20 }, (_, i) => (i === 9 ? `const cmd = 'rm' + $(echo x); // line 10` : `line ${i + 1} text`)).join('\n');

function quote(root: string, input: string) {
  return run(['quote'], root, {}, input);
}

test('an exact quote up to 5 lines off is found', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, 'src/a.ts:7 line 4 text\nsrc/a.ts:15 line 18 text\n');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'quote: 2 found, 0 not found\n');
});

test('a quote 6 lines off is a miss: exit 1 and one line per miss', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, 'src/a.ts:10 line 4 text\nsrc/a.ts:4 line 4 text\n');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/a.ts:10\nquote: 1 found, 1 not found\n');
});

test("a quote with ' and $( is found", () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, "src/a.ts:10 'rm' + $(echo x);\n");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'quote: 1 found, 0 not found\n');
});

test('<base>:<file>:<line> reads the file at that commit', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  commitAll(root, 'feat: add a');
  const base = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  write(root, 'src/a.ts', 'all new\n');
  commitAll(root, 'feat: rewrite a');
  const result = quote(root, `${base}:src/a.ts:3 line 3 text\nsrc/a.ts:3 line 3 text\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/a.ts:3\nquote: 1 found, 1 not found\n');
});

test('a missing file is a miss', () => {
  const root = project();
  const result = quote(root, 'src/none.ts:1 anything\n');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/none.ts:1\nquote: 0 found, 1 not found\n');
});

test('a bad line, no lines, or an argument is a usage error with exit 2', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  for (const [args, input] of [[['quote'], 'src/a.ts:1 line 1 text\nsrc/a.ts line 2\n'], [['quote'], '\n'], [['quote', 'x'], 'src/a.ts:1 line 1 text\n']] as const) {
    const result = run([...args], root, {}, input);
    assert.equal(result.status, 2, result.stdout);
    assert.match(result.stderr, /^usage: /);
    assert.equal(result.stdout, '');
  }
});

test('a path outside the repo, a folder, and a base that is not a hash are misses; a run from a subfolder reads from the repo root', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  write(root, 'docs/readme.md', 'docs\n');
  const outside = quote(root, '../outside.txt:1 anything\nsrc:1 anything\nHEAD~1:src/a.ts:3 line 3 text\n');
  assert.equal(outside.status, 1);
  assert.equal(outside.stdout, 'quote not found: ../outside.txt:1\nquote not found: src:1\nquote not found: HEAD~1:src/a.ts:3\nquote: 0 found, 3 not found\n');
  const sub = run(['quote'], join(root, 'docs'), {}, 'src/a.ts:3 line 3 text\n');
  assert.equal(sub.status, 0, sub.stderr);
});
