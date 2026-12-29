import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, renameSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, QUICK_FILE, RESULTS, addResult, commitAll, read, refusal, review, reviewProject, reviewQuick, run, saved, sh, tempDir, tree, type Block } from './helpers.ts';

// Saved results are written and removed only in the project (M-048.AC-09,
// .specstral/architecture/review-results.md ## Files).

const LOW: Block = { ...EMPTY_TITLE, severity: 'Low' };

// Moves the folder out of the project and puts a symlink to it in its place; returns the outside folder.
function linkOut(root: string, path: string): string {
  const outside = join(tempDir(), 'outside');
  mkdirSync(join(root, path), { recursive: true });
  renameSync(join(root, path), outside);
  symlinkSync(outside, join(root, path), 'dir');
  return outside;
}

for (const path of ['.specstral', '.specstral/.local', RESULTS, `${RESULTS}/M-001`]) {
  test(`M-048.AC-09: result add refuses when ${path} is a symlink, and the folder outside the project is unchanged`, () => {
    const root = reviewProject();
    saved(root, CORRECTNESS, review([EMPTY_TITLE]));
    const outside = linkOut(root, path);
    const before = tree(outside);
    const result = refusal(addResult(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, 'bug class': 'another' }])));
    assert.match(result.head, /^result-folder: /);
    assert.deepEqual(tree(outside), before);
  });
}

for (const path of ['.specstral', '.specstral/.local', RESULTS, `${RESULTS}/Q-001`]) {
  test(`M-048.AC-09: set released writes and removes nothing in the folder outside the project, when ${path} is a symlink`, () => {
    const root = reviewProject();
    reviewQuick(root);
    saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([LOW]));
    assert.equal(run(['set', 'Q-001', 'done'], root).status, 0);
    const outside = linkOut(root, path);
    const before = tree(outside);
    const result = run(['set', 'Q-001', 'released'], root);
    assert.deepEqual(tree(outside), before);
    assert.match(result.stderr, /\S/, 'no message says that the files stay');
    // The unit file itself is outside only when .specstral is the link.
    if (path !== '.specstral') {
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stderr, /^warn result-files: /);
      assert.match(read(root, QUICK_FILE), /\nstatus: released\n/);
    }
  });
}

// A linked worktree outside the project folder; with no branch, it is detached at HEAD.
function worktree(root: string, branch?: string): string {
  const dir = join(tempDir(), 'wt');
  sh(root, 'worktree', 'add', '-q', ...(branch === undefined ? ['--detach', dir, 'HEAD'] : [dir, branch]));
  assert.equal(existsSync(join(dir, '.specstral')), true);
  return dir;
}

test('M-048.AC-09: result add in a temporary worktree with no branch is refused, and Next: names the project folder', () => {
  const root = reviewProject();
  commitAll(root);
  const temp = worktree(root);
  const result = refusal(addResult(temp, CORRECTNESS, review([EMPTY_TITLE])));
  assert.match(result.head, /^result-worktree: /);
  assert.ok(result.next.includes(root), result.next);
  for (const dir of [temp, root]) assert.equal(existsSync(join(dir, RESULTS)), false, dir);
});

test('M-048.AC-09: Next: names the worktree that has the branch of the unit, when the main one is on another branch', () => {
  const root = reviewProject();
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  const branch = worktree(root, 'i-001-shop');
  const temp = join(dirname(branch), 'detached');
  sh(root, 'worktree', 'add', '-q', '--detach', temp, 'i-001-shop');
  const result = refusal(addResult(temp, CORRECTNESS, review([EMPTY_TITLE])));
  assert.match(result.head, /^result-worktree: /);
  assert.ok(result.next.includes(branch), result.next);
  assert.equal(saved(branch, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
});
