import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, MERGER, SECURITY, TRACE, addResult, defect, kind, listed, refusal, review, reviewProject, saved, sh, vote } from './helpers.ts';

// The lines of `result list` for a step with saved groups (M-049.AC-04,
// .specstral/architecture/finding-groups.md ## List).

const head = (root: string) => sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12);
const AT = 'correctness | src/store.ts:6';

test('M-049.AC-04: result list marks the groups of the step, with the highest confidence and the pre-existing mark of the whole group on the main finding', () => {
  const root = reviewProject();
  const at = head(root);
  saved(
    root,
    CORRECTNESS,
    review([
      // The groups: F-01 with F-03, F-02 with F-04, and F-05 with F-06; F-07 stays alone.
      defect('class-1', { confidence: 'low', 'pre-existing': 'yes' }),
      defect('class-2', { severity: 'High', confidence: 'medium', 'pre-existing': 'yes' }),
      defect('class-3', { confidence: 'high' }),
      defect('class-4', { severity: 'Low', confidence: 'low', 'pre-existing': 'yes' }),
      defect('class-5', { confidence: 'low' }),
      defect('class-6', { confidence: 'medium', 'pre-existing': 'yes' }),
      defect('class-7', { confidence: 'low', 'pre-existing': 'yes' }),
    ]),
  );
  assert.equal(saved(root, MERGER, 'group: F-01, F-03\ngroup: F-02, F-04\ngroup: F-05, F-06\n'), 'saved: F-01 with F-03; F-02 with F-04; F-05 with F-06');
  saved(root, TRACE, vote());
  assert.deepEqual(listed(root), [
    'results: M-001 review-1',
    `agent: reviewer 'correctness' at ${at}, later commit: no`,
    `agent: merger at ${at}, later commit: no`,
    `agent: verifier F-01 trace at ${at}, later commit: no`,
    `finding: F-01 | Medium | high | ${AT} | class-1: the invented defect class-1`,
    `finding: F-02 | High | medium | pre-existing | ${AT} | class-2: the invented defect class-2`,
    `finding: F-03 | Medium | high | ${AT} | class-3: the invented defect class-3 | same defect as: F-01`,
    `finding: F-04 | Low | low | pre-existing | ${AT} | class-4: the invented defect class-4 | same defect as: F-02`,
    `finding: F-05 | Medium | medium | ${AT} | class-5: the invented defect class-5`,
    `finding: F-06 | Medium | medium | pre-existing | ${AT} | class-6: the invented defect class-6 | same defect as: F-05`,
    `finding: F-07 | Medium | low | pre-existing | ${AT} | class-7: the invented defect class-7`,
    'vote: F-01 | trace | confirmed | Medium',
    'folder: .specstral/.local/results/M-001/',
  ]);
});

test('M-049.AC-04: "same defect as:" is the last field, also after a wrong citation', () => {
  const root = reviewProject();
  const found = review([defect('class-1'), defect('class-2', { rationale: 'the title is unchecked, src/store.ts:5 "name: string"' })]);
  assert.equal(refusal(addResult(root, CORRECTNESS, found)).head, 'result-quote: 1 quote not found, nothing saved:');
  saved(root, CORRECTNESS, found);
  saved(root, MERGER, 'group: F-01, F-02\n');
  assert.equal(kind(listed(root), 'finding')[1], `finding: F-02 | Medium | high | ${AT} | class-2: the invented defect class-2 | wrong citation: src/store.ts:5 | same defect as: F-01`);
});

test('M-049.AC-04: a merger with no groups adds only its agent line', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2', { 'pre-existing': 'yes', confidence: 'low' })]));
  const before = listed(root);
  saved(root, MERGER, 'No groups.\n');
  const [title, reviewer, ...rest] = before;
  assert.deepEqual(listed(root), [title, reviewer, `agent: merger at ${head(root)}, later commit: no`, ...rest]);
});

test('M-049.AC-04: a later step with no merger result prints no mark of a group, also for a finding that came back', () => {
  const root = reviewProject();
  const at = head(root);
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  saved(root, MERGER, 'group: F-01, F-02\n');
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], `F-01: closed: npm test passed after the fix\n${review([defect('class-2'), defect('class-3')])}`);
  assert.deepEqual(listed(root, 'review-2'), [
    'results: M-001 review-2',
    `agent: reviewer 'combined' at ${at}, later commit: no`,
    `finding: F-03 | Medium | high | ${AT} | class-3: the invented defect class-3`,
    'answer: F-01 | closed: npm test passed after the fix',
    `again: F-02 | reviewer 'combined' | Medium | src/store.ts:6 | class-2: the invented defect class-2`,
    'folder: .specstral/.local/results/M-001/',
  ]);
});

test('M-049.AC-04: the main finding stays the same, when another finding of the group comes back with a higher severity', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  saved(root, MERGER, 'group: F-01, F-02\n');
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'security'], review([defect('class-2', { severity: 'Critical' })])), 'again: F-02');
  assert.deepEqual(kind(listed(root), 'finding'), [
    `finding: F-01 | Medium | high | ${AT} | class-1: the invented defect class-1`,
    `finding: F-02 | Critical | high | ${AT} | class-2: the invented defect class-2 | same defect as: F-01`,
  ]);
  assert.equal(saved(root, ['M-001', 'review-3', 'reviewer', 'security'], review([])), 'saved: no findings');
});
