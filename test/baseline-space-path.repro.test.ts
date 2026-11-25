import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-11: a path with a space went unescaped into the space-separated fields of the baseline verb.
// A path field encodes `%` as `%25` and a space as `%20`, and the inputs take that form (M-016 D-27).

function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

let inputs = 0;
function fed(root: string, args: string[], input: string) {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return run(['baseline', ...args, '--input', file], root);
}

test('F-11: a unit of a folder with a space can be recorded by its printed ID', () => {
  const root = repo({ 'My App/a.ts': 'export const a = 1;\n' });
  const scan = run(['baseline', 'scan'], root);
  assert.equal(scan.status, 0, scan.stdout + scan.stderr);
  const units = fed(root, ['units'], '\n');
  assert.equal(units.status, 0, units.stdout + units.stderr);
  const line = units.stdout.split('\n').find((l) => l.startsWith('unit: My'))!;
  assert.match(line, /^unit: (\S+) (\S+) (\d+) (\d+)$/, `unit line has more than 4 fields: ${line}`);
  const id = line.split(' ')[1]!;
  assert.match(run(['baseline', 'next'], root).stdout, new RegExp(`^spawn: lens ${id}$`, 'm'));
  const rec = fed(root, ['record'], [`agent: lens ${id}`, 'No findings.', 'Checked: security; My App; no runs', 'Files not read: none', ''].join('\n'));
  assert.equal(rec.status, 0, rec.stdout + rec.stderr);
});

test('F-11: record names the unit of a folder with a space', () => {
  const root = repo({ 'My App/a.ts': 'export const a = 1;\n' });
  assert.equal(run(['baseline', 'scan'], root).status, 0);
  assert.equal(fed(root, ['units'], '\n').status, 0);
  assert.equal(run(['baseline', 'next'], root).status, 0);
  const ret = ['agent: lens My App#security', 'No findings.', 'Checked: security; My App; no runs', 'Files not read: none', ''].join('\n');
  const rec = fed(root, ['record'], ret);
  assert.equal(rec.status, 0, rec.stdout + rec.stderr);
});

test('F-11: a file name with spaces cannot forge the fields of a file: line', () => {
  const root = repo({ 'src/a.ts aws-access-key 3': 'x\n' });
  const scan = run(['baseline', 'scan'], root);
  assert.equal(scan.status, 0, scan.stdout + scan.stderr);
  const line = scan.stdout.split('\n').find((l) => l.startsWith('file: src/'))!;
  assert.match(line, /^file: (\S+) (\d+)$/, `file line has more than 2 fields: ${line}`);
});

test('F-11: the recon map can name an area with a space', () => {
  const root = repo({ 'My App/a.ts': 'export const a = 1;\n' });
  assert.equal(run(['baseline', 'scan'], root).status, 0);
  const units = fed(root, ['units'], 'area: My App http -\n');
  assert.equal(units.status, 0, units.stdout + units.stderr);
});
