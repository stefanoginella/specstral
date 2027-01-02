import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, RESULTS, TRACE, addResult, defect, refusal, review, reviewProject, saved, tree, vote } from './helpers.ts';

// Groups that come after a vote would change what the vote judged, so `result add … merger` refuses them
// (M-049.AC-02, .specstral/architecture/finding-groups.md ## Refusals; M-049 F-47).

function twoFindings(): string {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')])), 'saved: F-01, F-02');
  return root;
}

test('M-049.AC-02: the merger is refused alone in a step with a saved vote, for groups, for "No groups.", and for an input with other problems, and saves nothing', () => {
  const root = twoFindings();
  saved(root, TRACE, vote());
  const before = tree(join(root, RESULTS));
  for (const input of ['group: F-01, F-02\n', 'No groups.\n', 'group: F-99\nSee above.\n']) {
    const { head, problems, next } = refusal(addResult(root, MERGER, input));
    assert.equal(head, 'result-voted: the step review-1 has a saved vote already, and groups would change what it judged.', input);
    assert.deepEqual(problems, [], input);
    assert.match(next, /\breturn your full result\b.*\bthis error\b/s, input);
  }
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

for (const [input, line] of [
  ['group: F-01, F-02\n', 'saved: F-01 with F-02'],
  ['No groups.\n', 'saved: no groups'],
] as const) {
  test(`M-049.AC-02: with a saved vote and the saved line "${line}", a second merger is refused for the saved merger result, not for the vote`, () => {
    const root = twoFindings();
    assert.equal(saved(root, MERGER, input), line);
    saved(root, TRACE, vote());
    const before = tree(join(root, RESULTS));
    const { head, problems, next } = refusal(addResult(root, MERGER, 'group: F-01, F-02\n'));
    assert.equal(head, 'result-merger: the step review-1 has saved groups already, and one merger counts.');
    assert.deepEqual(problems, []);
    assert.ok(next.includes(line), next);
    assert.deepEqual(tree(join(root, RESULTS)), before);
  });
}

test('M-049.AC-02: a vote of another step does not stop the merger of a step', () => {
  const root = twoFindings();
  saved(root, TRACE, vote());
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([defect('class-3'), defect('class-4')]));
  assert.equal(saved(root, ['M-001', 'review-2', 'merger'], 'group: F-03, F-04\n'), 'saved: F-03 with F-04');
});
