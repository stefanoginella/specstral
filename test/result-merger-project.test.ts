import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, RESULTS, TRACE, WS_SPEC, addResult, commitAll, defect, kind, listed, read, refusal, review, reviewProject, saved, sh, tempDir, tree, vote, write } from './helpers.ts';

// The rules of every `result add` hold for the merger and for a vote that names a finding of a group, so that
// no finding is lost (.specstral/architecture/finding-groups.md ## Verb, ## Flow; review-results.md ## Quotes).

function twoFindings(): string {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')])), 'saved: F-01, F-02');
  return root;
}

test('the groups of a unit that is not building are refused, and nothing is saved', () => {
  const root = twoFindings();
  write(root, WS_SPEC, read(root, WS_SPEC).replace('\nstatus: building\n', '\nstatus: done\n'));
  const before = tree(join(root, RESULTS));
  assert.match(refusal(addResult(root, MERGER, 'group: F-01, F-02\n')).head, /^result-state: M-001 is done/);
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

test('the groups are refused in a temporary worktree with no branch, and Next: names the project folder', () => {
  const root = twoFindings();
  commitAll(root);
  const temp = join(tempDir(), 'wt');
  sh(root, 'worktree', 'add', '-q', '--detach', temp, 'HEAD');
  const before = tree(join(root, RESULTS));
  const { head, next } = refusal(addResult(temp, MERGER, 'group: F-01, F-02\n'));
  assert.match(head, /^result-worktree: /);
  assert.ok(next.includes(root), next);
  assert.equal(existsSync(join(temp, RESULTS)), false);
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

test('the quote of an other defect that starts with the number of a finding is checked, also of a secret file', () => {
  const root = twoFindings();
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-01 with F-02');
  const other = (text: string) => vote({ 'other defect': `F-02: ${text}` });
  for (const [text, at] of [
    ['Medium src/store.ts:11 "items.slice(1)": the first item is missing', 'src/store.ts:11'],
    ['Low src/store.ts "secret file": git tracks it', 'src/store.ts'],
    ['Low src/store.ts (secret file): git tracks it', 'src/store.ts'],
  ] as const) {
    assert.deepEqual(refusal(addResult(root, TRACE, other(text))).problems, [`vote, other defect: quote not found: ${at}`]);
  }
  const right = 'Low config/service.key "secret file": git tracks it';
  assert.equal(saved(root, TRACE, other(right)), 'saved: F-01 trace confirmed');
  assert.deepEqual(kind(listed(root), 'other defect'), [`other defect: F-01 trace | F-02: ${right}`]);
});
