import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, refusal, review, reviewProject, run, saved, tree } from './helpers.ts';

// The lock of the results folder: a save waits up to 10 seconds for it, then it refuses (M-048.AC-01,
// M-048 F-101, .specstral/architecture/review-results.md ## Files, result-lock).

const LOCK = `${RESULTS}/M-001/.lock`;

// Each look at the clock of the command is one second later, so no test waits for 10 real seconds. The
// lock goes away at the look `free`, if one is given.
function clock(root: string, free = 0): Record<string, string> {
  const code = `import { rmdirSync } from 'node:fs'; const start = Date.now(); let looks = 0; Date.now = () => { if (++looks === ${free}) rmdirSync(${JSON.stringify(join(root, LOCK))}); return start + looks * 1000; };`;
  return { NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(code)}` };
}

test('M-048.AC-01: result add refuses and saves nothing, when another process holds the lock for more than 10 seconds', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  mkdirSync(join(root, LOCK));
  const before = tree(join(root, RESULTS));
  const result = run(['result', 'add', ...SECURITY], root, clock(root), review([EMPTY_TITLE]));
  assert.match(refusal(result).head, /^result-lock: .*\b10 s/);
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

test('M-048.AC-01: result add waits for the lock and saves, when the other process frees it within 10 seconds', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  mkdirSync(join(root, LOCK));
  const result = run(['result', 'add', ...SECURITY], root, clock(root, 9), review([EMPTY_TITLE]));
  assert.equal(result.stdout, 'again: F-01\n', result.stderr);
  assert.equal(existsSync(join(root, LOCK)), false);
});
