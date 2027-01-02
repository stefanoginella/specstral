import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { EMPTY_TITLE, QUICK_FILE, RESULTS, linkOut, read, refusal, review, reviewProject, reviewQuick, run, saved, tree } from './helpers.ts';

// set <ID> released writes the state only in the project (M-048.AC-09, D-16, M-048 F-20,
// .specstral/architecture/review-results.md ## Files).

const INITIATIVE = '.specstral/initiatives/I-001-shop';
const PLAN = `${INITIATIVE}/plan.md`;
const LOW = { ...EMPTY_TITLE, severity: 'Low' };

const LINKS: Array<[id: string, file: string, before: string, path: string]> = [
  ['Q-001', QUICK_FILE, 'done', '.specstral/quick'],
  ['Q-001', QUICK_FILE, 'done', QUICK_FILE],
  ['I-001', PLAN, 'active', '.specstral/initiatives'],
  ['I-001', PLAN, 'active', INITIATIVE],
  ['I-001', PLAN, 'active', PLAN],
];

for (const [id, file, before, path] of LINKS) {
  test(`M-048.AC-09: set ${id} released refuses, changes no state, and removes no result, when ${path} is a symlink`, () => {
    const root = reviewProject();
    reviewQuick(root);
    for (const unit of ['M-001', 'Q-001']) {
      saved(root, [unit, 'review-1', 'reviewer', 'combined'], review([LOW]));
      assert.equal(run(['set', unit, 'done'], root).status, 0);
    }
    const outside = join(linkOut(root, path), '..');
    const files = tree(outside);
    const results = tree(join(root, RESULTS));
    const { head } = refusal(run(['set', id, 'released'], root));
    assert.ok(head.startsWith('result-folder: ') && head.includes(path), head);
    assert.match(read(root, file), new RegExp(`\\nstatus: ${before}\\n`));
    assert.deepEqual(tree(outside), files);
    assert.deepEqual(tree(join(root, RESULTS)), results);
  });
}
