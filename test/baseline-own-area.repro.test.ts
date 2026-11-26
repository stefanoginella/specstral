import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-70: the scope's own area held every file of the scope, so a file of a folder that no other
// area line names went to it, not to its first folder below the scope.

function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

let inputs = 0;
function unitIds(root: string, args: string[], map: string): string[] {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, map);
  const out = run(['baseline', 'units', ...args, '--input', file], root);
  assert.equal(out.status, 0, out.stdout + out.stderr);
  return out.stdout.split('\n').filter((l) => l.startsWith('unit: ')).map((l) => l.split(' ')[1]!);
}

const CODE = 'export const a = 1;\n';

test('F-70: the root area holds only the top files; src/lib goes to src', () => {
  const root = repo({ 'server.js': CODE, 'index.html': '<p>hi</p>\n', 'src/api/a.ts': CODE, 'src/lib/x.ts': CODE });
  const scan = run(['baseline', 'scan'], root);
  assert.match(scan.stdout, /^path: \.$/m, scan.stdout);
  const ids = unitIds(root, [], 'area: . http ui\narea: src/api http -\n');
  assert.deepEqual(ids.filter((id) => id.startsWith('src#')).sort(), ['src#contract', 'src#correctness', 'src#security'], ids.join('\n'));
  assert.deepEqual(ids.filter((id) => id.startsWith('.#')).sort(), ['.#contract', '.#correctness', '.#security', '.#ui'], ids.join('\n'));
});

test('F-70: the area of a path scope holds only its top files; app/lib goes to app/lib', () => {
  const root = repo({ 'app/server.js': CODE, 'app/lib/x.ts': CODE });
  const scan = run(['baseline', 'scan', 'app'], root);
  assert.match(scan.stdout, /^path: app$/m, scan.stdout);
  const ids = unitIds(root, ['app'], 'area: app http ui\n');
  assert.deepEqual(ids.filter((id) => id.startsWith('app/lib#')).sort(), ['app/lib#contract', 'app/lib#correctness', 'app/lib#security'], ids.join('\n'));
  assert.deepEqual(ids.filter((id) => id.startsWith('app#')).sort(), ['app#contract', 'app#correctness', 'app#security', 'app#ui'], ids.join('\n'));
});
