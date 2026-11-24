import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, sh } from './helpers.ts';

function commit(dir: string, path: string, content: string, message: string): string {
  write(dir, path, content);
  sh(dir, 'add', '-A');
  sh(dir, 'commit', '-q', '-m', message);
  return sh(dir, 'rev-parse', 'HEAD^{commit}').trim();
}

test('repro: main..feat lists only the files of the feat commits', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  commit(root, 'a.ts', 'export const a = 1;\n', 'feat: add a');
  sh(root, 'switch', '-q', '-c', 'feat');
  commit(root, 'f.ts', 'export const f = 1;\n', 'feat: add f');
  sh(root, 'switch', '-q', 'main');
  commit(root, 'a.ts', 'export const a = 2;\n', 'feat: change a on main');
  const out = run(['target', 'main..feat'], root, {});
  const files = out.stdout.split('\n').filter((l) => l.startsWith('file: ')).map((l) => l.replace(/^file: /, '').split(/\s/)[0]);
  assert.deepEqual(files, ['f.ts']);
});
