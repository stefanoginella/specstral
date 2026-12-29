import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, QUICK_FILE, RESULTS, WS_SPEC, addResult, findingRow, read, refusal, review, reviewProject, reviewQuick, reviewRecord, run, saved, tempDir, write } from './helpers.ts';

// The edge cases of the rule finding-row (M-048.AC-07) and of the removal at released (M-048.AC-09),
// .specstral/architecture/review-results.md ## Check and release.

function issues(root: string, ...args: string[]): string[] {
  return run(['check', ...args], root).stdout.split('\n').filter((l) => / finding-row: /.test(l));
}

// Moves the folder out of the project and puts a symlink to it in its place.
function linkOut(root: string, path: string): void {
  const outside = join(tempDir(), 'outside');
  mkdirSync(join(root, path), { recursive: true });
  renameSync(join(root, path), outside);
  symlinkSync(outside, join(root, path), 'dir');
}

test('M-048.AC-07: a symlink in place of the folder of one unit is a warning, and check still names the missing row of the next unit', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([EMPTY_TITLE]));
  linkOut(root, `${RESULTS}/M-001`);
  const [link, row, ...more] = issues(root);
  assert.match(link ?? '', /^warn \.specstral\/\.local\/results\/M-001 finding-row: .* is a symlink\./);
  assert.match(row ?? '', /^error \.specstral\/quick\/Q-001-typo\.md finding-row: .*\bF-01\b/);
  assert.deepEqual(more, []);
  assert.equal(run(['set', 'M-001', 'done'], root).status, 0);
});

test('M-048.AC-07: a symlink above the folders of two building units is one warning', () => {
  const root = reviewProject();
  reviewQuick(root);
  linkOut(root, '.specstral/.local');
  assert.equal(issues(root).length, 1);
  assert.match(issues(root)[0]!, /^warn \.specstral\/\.local finding-row: /);
});

test('M-048.AC-07: the ID of a finding in another cell or section is no row', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const text = read(root, CART_REPORT);
  write(root, CART_REPORT, `${text.slice(0, text.indexOf('## Checklist'))}${reviewRecord([findingRow('F-02', 'Medium', 'rejected: the same as F-01')], ['- F-02: see F-01'])}`);
  assert.equal(issues(root, 'M-001').length, 1);
  assert.match(issues(root, 'M-001')[0]!, /\bF-01\b/);
});

test('M-048.AC-07: a missing record file is named in the error', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  rmSync(join(root, CART_REPORT));
  const [first = '', ...more] = issues(root, 'M-001');
  assert.ok(first.startsWith(`error ${CART_REPORT} finding-row: `), first);
  assert.match(first, /\bF-01\b.* Next: add its row to ## Findings/);
  assert.deepEqual(more, []);
});

test('M-048.AC-07: a state with only a refused try gives no error', () => {
  const root = reviewProject();
  assert.equal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, quote: 'Number(title)' }])).status, 1);
  assert.match(read(root, `${RESULTS}/M-001/state.json`), /"tries"/);
  assert.deepEqual(issues(root), []);
  assert.equal(run(['set', 'M-001', 'done'], root).status, 0);
  assert.match(read(root, WS_SPEC), /\nstatus: done\n/);
});

test('M-048.AC-09: set released refuses when .specstral is a symlink, and the state stays', () => {
  const root = reviewProject();
  reviewQuick(root);
  assert.equal(run(['set', 'Q-001', 'done'], root).status, 0);
  linkOut(root, '.specstral');
  assert.match(refusal(run(['set', 'Q-001', 'released'], root)).head, /^result-folder: \.specstral is a symlink\.$/);
  assert.match(read(root, QUICK_FILE), /\nstatus: done\n/);
});
