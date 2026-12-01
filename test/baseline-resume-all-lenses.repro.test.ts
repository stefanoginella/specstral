import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-06: --all-lenses counts only on the first `units` call; a later call reads no map and adds no
// unit, so a resume with --all-lenses adds no correctness or contract unit for a file from a
// security lens's Files not read.
test('F-06: units --all-lenses on a resume adds no correctness or contract unit for a Files not read file', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/b/f.ts', 'export const f = 1;\n');
  write(root, 'src/b/g.ts', 'export const g = 2;\n');
  commitAll(root, 'feat: add the app');
  let inputs = 0;
  const ok = (args: string[], input?: string) => {
    const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
    if (input !== undefined) write(root, file, input);
    const r = run(['baseline', ...args, ...(input === undefined ? [] : ['--input', file])], root);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
  };
  ok(['scan', 'src']);
  ok(['units', 'src', '--budget', '9'], 'area: src/b - -\n');
  assert.match(ok(['next', 'src', '--max', '1']), /^spawn: lens src\/b#security$/m);
  const ret = ['agent: lens src/b#security', 'No findings.', 'Checked: security; src/b/f.ts; no runs', 'Files not read: src/b/g.ts', ''].join('\n');
  const rec = ok(['record', 'src'], ret);
  assert.match(rec, /src\/b\/g\.ts#security/, rec);
  const out = ok(['units', 'src', '--all-lenses']);
  const ids = out.split('\n').filter((l) => l.startsWith('unit: ')).map((l) => l.split(' ')[1]);
  assert.deepEqual(ids.filter((id) => id!.startsWith('src/b/g.ts#')), ['src/b/g.ts#security'], out);
});
