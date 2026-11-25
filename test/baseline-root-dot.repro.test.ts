import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-05: outside workspace mode, `baseline scan` (no path) and `baseline units .` are the same root scope.
test('F-05 repro: a root run started with no path resumes with `.`', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/app.ts', 'export const a = 1;\n');
  commitAll(root, 'feat: add the app');
  const scan = run(['baseline', 'scan'], root, {}, '');
  assert.equal(scan.status, 0, scan.stdout + scan.stderr);
  write(root, '.specstral/.local/tmp/repro-input.txt', 'area: src - -\n');
  const units = run(['baseline', 'units', '.', '--input', '.specstral/.local/tmp/repro-input.txt'], root);
  assert.equal(units.status, 0, units.stdout + units.stderr);
});
