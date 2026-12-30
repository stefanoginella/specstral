import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, CORRECTNESS, MERGER, defect, findingRow, review, reviewProject, reviewRecord, saved, write } from './helpers.ts';

test('M-049.AC-01: the numbers of the findings are compared as numbers, so F-99 comes before F-100', () => {
  const root = reviewProject();
  write(root, CART_REPORT, '---\nid: M-001\n---\n\n' + reviewRecord([findingRow('F-97', 'Low')], []));
  assert.equal(saved(root, CORRECTNESS, review([1, 2, 3, 4].map((n) => defect('class-' + n, { severity: 'Medium' })))), 'saved: F-98, F-99, F-100, F-101');
  assert.equal(saved(root, MERGER, 'group: F-100, F-99\ngroup: F-101, F-98\n'), 'saved: F-98 with F-101; F-99 with F-100');
});
