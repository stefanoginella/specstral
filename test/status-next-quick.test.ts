import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, sh, commitAll } from './helpers.ts';

// Q-027.AC-03 (.specstral/quick/Q-027-ci-links-idle-next.md): when no other row of the
// next-command table matches and the current branch is no unmerged branch, `specstral status`
// names `/specstral:quick` next to `/specstral:plan`; on an unmerged explore branch it still prints
// `Next: /specstral:plan`.

const IDLE = 'Next: /specstral:plan, or /specstral:quick for a small change to released work';

function next(root: string): string {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n').at(-1) ?? '';
}

const explore = (root: string) => {
  sh(root, 'switch', '-q', '-c', 'r-001-explore-idea');
  write(root, '.specstral/research/R-001-explore-idea.md', '---\nid: R-001\ntitle: explore idea\ndate: 2026-01-01\n---\n');
  commitAll(root);
};

test('Q-027.AC-03: status names /specstral:quick next to /specstral:plan on the default branch of a project with nothing open', () => {
  assert.equal(next(project()), IDLE);
});

test('Q-027.AC-03: status names /specstral:quick next to /specstral:plan when all work is released and every unit branch is merged', () => {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: released\n---\n');
  write(root, '.specstral/initiatives/I-001-shop/milestones/M-001-m1/spec.md', '---\nid: M-001\ntitle: step 1\ntype: feature\nrigor: lean\nuat: no\nstatus: done\n---\n');
  commitAll(root);
  sh(root, 'switch', '-q', '-c', 'q-001-fix');
  write(root, '.specstral/quick/Q-001-fix.md', '---\nid: Q-001\ntitle: fix\ntype: feature\nrigor: lean\nstatus: released\n---\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-fix');
  sh(root, 'tag', '-a', 'v0.1.0', '-m', 'v0.1.0');
  assert.equal(next(root), IDLE, 'on the default branch');
  sh(root, 'switch', '-q', 'q-001-fix');
  assert.equal(next(root), IDLE, 'on a unit branch that is merged');
});

test('Q-027.AC-03: status still prints Next: /specstral:plan alone on an unmerged explore branch', () => {
  const root = project();
  explore(root);
  assert.equal(next(root), 'Next: /specstral:plan');
});
