import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, clientRepo, commitAll, ignore, project, read, run, sh, workspaceKey, write, wsReport } from './helpers.ts';

// Finding: a unit with a root AC-test commit (before workspace mode) that records a client AC-test
// commit after a gate-3 amendment gets a tamper error on its root commit, which it cannot fix.
test('mixed root and client AC-test commits: no tamper error on the root commit', () => {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n- `workspace/test/**/*.test.js`\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
  write(root, WS_SPEC, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n');
  for (const args of [['set', 'M-001', 'defined', '--approve'], ['set', 'M-001', 'building']]) assert.equal(run(args, root).status, 0);
  commitAll(root, 'docs: define the cart');
  write(root, 'test/cart.test.ts', '// M-001.AC-01\n');
  commitAll(root, 'test: add the cart AC tests');
  const r1 = run(['set', 'M-001', 'building', '--ac-tests'], root);
  assert.equal(r1.status, 0, r1.stderr);
  commitAll(root, 'docs: record the AC-test commit');
  // workspace mode goes on
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  commitAll(root, 'chore: workspace on');
  // gate-3 amendment: a new AC, re-approval
  write(root, WS_SPEC, read(root, WS_SPEC) + '- AC-02: The cart shows zero, when it is empty.\n');
  for (const args of [['set', 'M-001', 'defined', '--approve'], ['set', 'M-001', 'building']]) {
    const r = run(args, root);
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stderr}`);
  }
  commitAll(root, 'docs: amend the cart');
  sh(client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(client, { 'test/cart.test.js': "test('cart shows zero when empty', () => {});\n" }, 'test: add the empty cart test');
  write(root, WS_REPORT, wsReport([`${commit}: test: add the empty cart test`]));
  const r2 = run(['set', 'M-001', 'building', '--ac-tests'], root);
  assert.equal(r2.status, 0, r2.stderr);
  commitAll(root, 'docs: record the client AC-test commit');
  const check = run(['check', 'M-001'], root);
  const tamper = check.stdout.split('\n').filter((l) => / tamper: /.test(l));
  assert.deepEqual(tamper, [], 'tamper errors on the mixed record');
});
