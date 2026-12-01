import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, sh } from './helpers.ts';

function values(stdout: string, key: string): string[] {
  return stdout.split('\n').filter((l) => l.startsWith(`${key}: `)).map((l) => l.slice(key.length + 2));
}

test('M-015.AC-01: a staged rename prints one skipped: line by its new path, counted once', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/old-name.ts', 'export const a = 1;\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add old');
  sh(root, 'switch', '-q', '-c', 'feature-r');
  write(root, 'src/b.ts', 'export const b = 2;\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add b');
  sh(root, 'mv', 'src/old-name.ts', 'src/new-name.ts');
  const r = run(['target'], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(values(r.stdout, 'skipped'), ['src/new-name.ts'], r.stdout);
  assert.deepEqual(values(r.stdout, 'uncommitted'), ['1 files'], r.stdout);
});
