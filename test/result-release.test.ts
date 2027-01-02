import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { EMPTY_TITLE, QUICK_FILE, RESULTS, read, review, reviewProject, reviewQuick, run, saved, tree, type Block } from './helpers.ts';

// set <ID> released removes the saved results (M-048.AC-08, I-010 D-10,
// .specstral/architecture/review-results.md ## Check and release).

const LOW: Block = { ...EMPTY_TITLE, severity: 'Low' };

function save(root: string, id: string): void {
  saved(root, [id, 'review-1', 'reviewer', 'combined'], review([LOW]));
  assert.equal(existsSync(join(root, RESULTS, id, 'F-01.md')), true);
}

function ok(root: string, ...args: string[]): { stdout: string; stderr: string } {
  const result = run(['set', ...args], root);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

test('M-048.AC-08: set released removes the saved results of the quick, and no file of another unit', () => {
  const root = reviewProject();
  reviewQuick(root);
  reviewQuick(root, 'Q-002', 'label');
  for (const id of ['M-001', 'Q-001', 'Q-002']) save(root, id);
  ok(root, 'Q-001', 'done');
  const before = tree(join(root, RESULTS));
  assert.deepEqual(ok(root, 'Q-001', 'released'), { status: 0, stdout: 'Q-001: done → released\n', stderr: '' });
  assert.equal(existsSync(join(root, RESULTS, 'Q-001')), false);
  assert.deepEqual(tree(join(root, RESULTS)), Object.fromEntries(Object.entries(before).filter(([path]) => !path.startsWith('Q-001/'))));
});

test('M-048.AC-08: set released removes the saved results of each milestone of the initiative, and no file of a quick', () => {
  const root = reviewProject({ milestones: [['M-001', 'cart'], ['M-002', 'search']] });
  reviewQuick(root);
  for (const id of ['M-001', 'M-002', 'Q-001']) save(root, id);
  for (const id of ['M-001', 'M-002']) ok(root, id, 'done');
  assert.deepEqual(ok(root, 'I-001', 'released'), { status: 0, stdout: 'I-001: active → released\n', stderr: '' });
  assert.equal(existsSync(join(root, RESULTS, 'M-001')), false);
  assert.equal(existsSync(join(root, RESULTS, 'M-002')), false);
  assert.equal(existsSync(join(root, RESULTS, 'Q-001/F-01.md')), true);
});

test('M-048.AC-08: set released of a unit with no saved results works as before, with no warning', () => {
  const root = reviewProject();
  reviewQuick(root);
  ok(root, 'Q-001', 'done');
  assert.deepEqual(ok(root, 'Q-001', 'released'), { status: 0, stdout: 'Q-001: done → released\n', stderr: '' });
});

test('M-048.AC-08: when the files cannot be removed, the state still changes and a warning names the folder', () => {
  const root = reviewProject();
  reviewQuick(root);
  save(root, 'Q-001');
  ok(root, 'Q-001', 'done');
  const folder = join(root, RESULTS, 'Q-001');
  chmodSync(folder, 0o500);
  const result = ok(root, 'Q-001', 'released');
  chmodSync(folder, 0o700);
  assert.equal(result.stdout, 'Q-001: done → released\n');
  assert.match(result.stderr, /^warn result-files: \.specstral\/\.local\/results\/Q-001\b/);
  assert.match(read(root, QUICK_FILE), /\nstatus: released\n/);
});
