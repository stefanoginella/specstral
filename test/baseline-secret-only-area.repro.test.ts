import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-07: an area or scope that holds only secret files got no unit, so no lens checked the secret
// file by name, and a scope of only secret files could not be reported or finished (M-016 D-29).

function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

let inputs = 0;
function units(root: string, args: string[], map: string) {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, map);
  return run(['baseline', 'units', ...args, '--input', file], root);
}

const TOKEN = ['pq7Xw2', 'Lm9Rt4'].join('');

test('F-07: a scope of only a tracked secret file gets a unit that carries it', () => {
  const root = repo({ 'cfg/.env': `API_TOKEN=${TOKEN}\n`, 'src/app.ts': 'export const a = 1;\n' });
  run(['baseline', 'scan', 'cfg'], root);
  const out = units(root, ['cfg'], 'area: cfg - -\n');
  assert.match(out.stdout, /^unit: /m, 'no unit for the scope of only a secret file');
});

test('F-07: an area of only a secret file in a whole-repo scope gets a unit', () => {
  const root = repo({ 'cfg/.env': `API_TOKEN=${TOKEN}\n`, 'src/app.ts': 'export const a = 1;\n' });
  run(['baseline', 'scan'], root);
  const out = units(root, [], 'area: src - -\narea: cfg - -\n');
  assert.match(out.stdout, /^unit: cfg#/m, 'no unit for the area cfg, which holds only cfg/.env');
});

test('F-07: the unit of an area of only secret files is one security unit, and next names the secret file', () => {
  const root = repo({ 'cfg/.env': `API_TOKEN=${TOKEN}\n`, 'src/app.ts': 'export const a = 1;\n' });
  run(['baseline', 'scan'], root);
  const out = units(root, [], 'area: src - -\narea: cfg - -\n');
  assert.deepEqual(out.stdout.split('\n').filter((l) => l.startsWith('unit: cfg')), ['unit: cfg#security security 0 0'], out.stdout);
  const next = run(['baseline', 'next'], root).stdout;
  assert.match(next, /^spawn: lens cfg#security\n {2}secret: cfg\/\.env$/m, next);
});
