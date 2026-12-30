import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { EMPTY_TITLE, RESULTS, review, reviewProject, run, saved, tree, write } from './helpers.ts';

// The release of one initiative keeps the open findings of another one (M-048.AC-08, M-048 F-52).

test('M-048.AC-08: set released of an initiative keeps the saved results of a milestone of another initiative', () => {
  const root = reviewProject();
  const set = (...args: string[]) => {
    const result = run(['set', ...args], root);
    assert.equal(result.status, 0, result.stderr);
  };
  const other = '.specstral/initiatives/I-002-blog';
  write(root, `${other}/plan.md`, '---\nid: I-002\ntitle: blog\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-002 | posts | | | → spec.md | |\n');
  write(root, `${other}/milestones/M-002-posts/spec.md`, '---\nid: M-002\ntitle: posts\ntype: docs\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The guide names each post, when a user opens it.\n');
  set('M-002', 'defined', '--approve');
  set('M-002', 'building');
  for (const id of ['M-001', 'M-002']) saved(root, [id, 'review-1', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, severity: 'Low' }]));
  const before = tree(join(root, RESULTS, 'M-002'));
  assert.ok('F-01.md' in before);
  set('M-001', 'done');
  set('I-001', 'released');
  assert.equal(existsSync(join(root, RESULTS, 'M-001')), false);
  assert.deepEqual(tree(join(root, RESULTS, 'M-002')), before);
});
