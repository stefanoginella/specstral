import { test } from 'node:test';
import assert from 'node:assert/strict';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll } from './helpers.ts';

// Repro (M-015 F-11): a diff target listed a changed symlink as a file, so a lens that reads the
// file follows the link out of the target, to a secret file such as ../.env. A symlink is left
// out of the file: lines, as a path target already leaves it out.

test('repro: a branch that adds a symlink to ../.env lists no file: line for it', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  commitAll(root, 'chore: ignore');
  sh(root, 'switch', '-q', '-c', 'feature-x');
  write(root, 'src/a.ts', 'export const a = 1;\n');
  symlinkSync('../../.env', join(root, 'src/config.ts'));
  commitAll(root, 'feat: add a and the config');
  const result = run(['target', 'feature-x'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const files = result.stdout.split('\n').filter((l) => l.startsWith('file: '));
  assert.deepEqual(files, ['file: src/a.ts'], result.stdout);
});
