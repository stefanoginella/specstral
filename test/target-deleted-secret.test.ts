import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, sh, commitAll } from './helpers.ts';

// M-015 D-25, adhoc-review.md "a deleted one too": a branch that deletes a committed
// secret file prints a secret: line for it, and no file: line.

test('M-015.AC-07: a branch that deletes a committed .env prints secret: .env', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, '.env', 'TOKEN=not-a-real-token\n');
  commitAll(root, 'chore: add the config');
  sh(root, 'switch', '-q', '-c', 'feature-d');
  sh(root, 'rm', '-q', '.env');
  write(root, 'src/a.ts', 'export const a = 1;\n');
  commitAll(root, 'chore: drop the config');
  const result = run(['target', 'feature-d'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const lines = result.stdout.split('\n');
  assert.deepEqual(lines.filter((l) => l.startsWith('secret: ')), ['secret: .env'], result.stdout);
  assert.deepEqual(lines.filter((l) => l.startsWith('file: ')), ['file: src/a.ts'], result.stdout);
});
