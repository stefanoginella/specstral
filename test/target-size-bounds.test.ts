import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll } from './helpers.ts';

// The size limit of `specstral target` with bounded reads (M-015.AC-03, F-19,
// .specstral/architecture/adhoc-review.md ## Targets): a binary file over git's 8000-byte check
// does not count; a text file whose size alone is over the limit is refused, never dropped as 0;
// the limit counts chars, not bytes.

function values(out: string, key: string): string[] {
  return out.split('\n').filter((l) => l.startsWith(`${key}: `)).map((l) => l.slice(key.length + 2));
}

function repo(): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/list.ts', 'export const list = 1;\n');
  commitAll(root, 'feat: add list');
  return root;
}

// 2 MB with a NUL byte at the start: binary by git's rule.
const BINARY = Buffer.concat([Buffer.from([0]), Buffer.alloc(2_000_000, 0x61)]);
// 700,000 bytes of ASCII: over the limit by its size alone.
const HUGE = `${'a'.repeat(699_999)}\n`;
// 200,000 chars in 400,000 bytes: at the limit.
const WIDE = 'é'.repeat(200_000);

for (const kind of ['branch', 'path'] as const) {
  const target = (root: string, name: string) => run(['target', kind === 'branch' ? name : `${name}/`], root);
  const add = (root: string, name: string, files: Record<string, string | Buffer>) => {
    if (kind === 'branch') sh(root, 'switch', '-q', '-c', name);
    write(root, `${name}/.keep`, '');
    for (const [file, content] of Object.entries(files)) writeFileSync(join(root, name, file), content);
    commitAll(root, `chore: add ${name}`);
    if (kind === 'branch') sh(root, 'switch', '-q', 'main');
  };

  test(`M-015.AC-03: a ${kind} target leaves out a binary file over 8000 bytes and counts its text files`, () => {
    const root = repo();
    add(root, 'bin', { 'blob.bin': BINARY, 'a.ts': 'export const a = 1;\n' });
    const result = target(root, 'bin');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(values(result.stdout, 'file'), ['bin/.keep', 'bin/a.ts'], result.stdout);
    assert.deepEqual(values(result.stdout, 'size'), ['2 files, 20 chars'], result.stdout);
  });

  test(`M-015.AC-03: a ${kind} target with a text file over the limit by its size alone is refused`, () => {
    const root = repo();
    add(root, 'huge', { 'data.txt': HUGE });
    const result = target(root, 'huge');
    const out = result.stdout + result.stderr;
    assert.equal(result.status, 1, out);
    assert.match(out, /^refused: .*\bover the limit of 200,000\b/m, out);
    assert.deepEqual(values(out, 'file'), [], out);
  });

  test(`M-015.AC-03: a ${kind} target with 200,000 chars in 400,000 bytes passes`, () => {
    const root = repo();
    add(root, 'wide', { 'text.txt': WIDE });
    const result = target(root, 'wide');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(values(result.stdout, 'size'), ['2 files, 200000 chars'], result.stdout);
  });
}
