import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, sh, commitAll } from './helpers.ts';

// Row 4a of the `Next:` table (.specstral/architecture/cli.md ## CLI, Q-043): a milestone is
// reopened when it is `defined` or `building` and a commit in the history of the current branch
// holds its spec.md as `done`.

const I = '.specstral/initiatives/I-001-shop';

// I-001 with a row per milestone, in the given order.
function shop(...order: number[]): string {
  const root = project();
  write(root, `${I}/plan.md`, `---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n${order.map((n) => `| M-00${n} | m${n} | | | → spec.md | |\n`).join('')}`);
  return root;
}

function milestone(root: string, n: number, status: string, uat = 'no', checklist = '- [x] AC-01\n- [x] review\n'): void {
  write(root, `${I}/milestones/M-00${n}-m${n}/spec.md`, `---\nid: M-00${n}\ntitle: step ${n}\ntype: feature\nrigor: lean\nuat: ${uat}\nstatus: ${status}\n---\n`);
  write(root, `${I}/milestones/M-00${n}-m${n}/report.md`, `---\nid: M-00${n}\n---\n\n## Checklist\n\n${checklist}`);
}

function next(root: string): string {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd().split('\n').at(-1) ?? '';
}

for (const uat of ['no', 'yes']) {
  test(`Q-043.AC-03: status names uat for a reopened milestone with uat: ${uat}, also after a new approval, with an open checklist item, or behind a planned milestone`, () => {
    const root = shop(1, 2);
    milestone(root, 1, 'planned');
    milestone(root, 2, 'done', uat);
    commitAll(root, 'docs: record step 2');
    assert.equal(next(root), 'Next: /specstral:define M-001');
    milestone(root, 2, 'building', uat);
    assert.equal(next(root), 'Next: /specstral:uat M-002');
    commitAll(root, 'docs: record the reopen');
    assert.equal(next(root), 'Next: /specstral:uat M-002', 'after a commit of the reopen');
    milestone(root, 2, 'defined', uat);
    assert.equal(next(root), 'Next: /specstral:uat M-002', 'after a new approval');
    milestone(root, 2, 'building', uat, '- [x] AC-01\n- [ ] review\n');
    assert.equal(next(root), 'Next: /specstral:uat M-002', 'with an open checklist item');
    milestone(root, 2, 'done', uat);
    assert.equal(next(root), 'Next: /specstral:define M-001', 'when it is done again');
  });
}

test('Q-043.AC-03: status names uat only from the commit on that holds the milestone as done in the history of the current branch', () => {
  const root = shop(1, 2);
  milestone(root, 1, 'done');
  milestone(root, 2, 'building');
  commitAll(root, 'docs: build step 2');
  assert.equal(next(root), 'Next: /specstral:build M-002', 'never done');
  sh(root, 'switch', '-q', '-c', 'other');
  milestone(root, 2, 'done');
  commitAll(root, 'docs: record step 2');
  sh(root, 'switch', '-q', 'main');
  assert.equal(next(root), 'Next: /specstral:build M-002', 'done only on another branch');
  sh(root, 'merge', '-q', '--ff-only', 'other');
  milestone(root, 2, 'building');
  assert.equal(next(root), 'Next: /specstral:uat M-002', 'done, then reopened');
});

test('Q-043.AC-03: status names uat for the first of two reopened milestones in the order of the rows', () => {
  const root = shop(2, 1);
  milestone(root, 1, 'done');
  milestone(root, 2, 'done');
  commitAll(root, 'docs: record the steps');
  milestone(root, 1, 'building');
  milestone(root, 2, 'defined');
  assert.equal(next(root), 'Next: /specstral:uat M-002');
});
