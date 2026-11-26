import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// A21 (M-016 re-review): a later `units` call (a budget answer, or a resume) prints the `pending`
// and `deferred` units and each `not run:` unit (baseline-review.md ## Verb); the `not run:` lines
// came only on the first call.

function ok(r: RunResult): string {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}
// M-017.AC-02: each class with no signal file adds a `not run:` line; the later call prints them too.
const notRun = (out: string) => out.split('\n').filter((l) => l.startsWith('not run: '));

test('A21: a later units call prints each not run: unit, as the first one does', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', 'export const guard = (t: string, e: string) => t === e;\n');
  write(root, 'src/big/data.ts', `export const rows = [\n${'  "x",\n'.repeat(40_000)}];\n`);
  commitAll(root, 'feat: add the app');
  const b = (args: string[]) => ok(run(['baseline', ...args], root));
  b(['scan', 'src']);
  write(root, '.specstral/.local/tmp/map.txt', 'area: src/api http -\narea: src/big - -\n');
  const first = notRun(b(['units', 'src', '--input', '.specstral/.local/tmp/map.txt']));
  assert.equal(first.length, 3 + 5, first.join('\n'));
  assert.deepEqual(notRun(b(['units', 'src', '--budget', '4'])), first);
});
