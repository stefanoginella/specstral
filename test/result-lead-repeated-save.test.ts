import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { DOCS, LEAD, RESULTS, addResult, kind, leadResult, listed, refusal, review, reviewProject, saved, tree } from './helpers.ts';

// A step takes one result of a review lead: a lead that lost the output of its save gets the saved line back, and no
// order to review again (M-053.AC-03, .specstral/architecture/review-lead.md ## Checks against the review).

const stopped = leadResult({ result: 'stopped', 'to ask': 'AC-01: may the limit be 1 second?' });
const FIRST: Record<string, string> = { complete: leadResult(), stopped };

for (const [name, first] of Object.entries(FIRST)) {
  test(`M-053.AC-03: after a ${name} result, a second one in the same step is refused in any form, the refusal gives the saved line, and nothing changes`, () => {
    const root = reviewProject();
    saved(root, DOCS, review([]));
    const line = saved(root, LEAD, first);
    const [files, list] = [tree(join(root, RESULTS)), listed(root, 'lead-1')];
    for (const second of [first, leadResult(), stopped, 'The review is done.\n']) {
      const { head, problems, next } = refusal(addResult(root, LEAD, second));
      assert.equal(head, 'result-lead: the step lead-1 has a saved result of a lead already, and one counts.');
      assert.deepEqual(problems, []);
      assert.ok(next.includes(line), next);
    }
    assert.deepEqual(tree(join(root, RESULTS)), files);
    assert.deepEqual(listed(root, 'lead-1'), list);
    assert.deepEqual(kind(list, 'result'), [`result: ${name}`]);
  });
}
