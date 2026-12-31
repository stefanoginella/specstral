import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, LEAD, buildResult, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, vote, workCommit, type WorkFields } from './helpers.ts';

// A complete result of a review lead with a result that an agent did not give (.specstral/architecture/review-lead.md
// ## Checks against the review): it protects the risk of a lost finding in .specstral/testing.md ## Risks.

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const refused = (root: string, fields: WorkFields, ...problems: string[]) => refusedForm(root, LEAD, leadResult(fields), problems, 'result-review');
const complete = (root: string, fields: WorkFields) => assert.match(saved(root, LEAD, leadResult(fields)), /^saved: review-lead lead-1, complete, /);
const noReviewer = (step: string, set: string) => `Agent: reviewer '${set}' (${step}): no result in its return shape`;

test('a blocker of a reviewer whose step has no saved reviewer takes the place of that review, and of no lens that it does not name', () => {
  const fixed = reviewProject();
  saved(fixed, ['M-001', 'review-1', 'reviewer', 'docs'], review([defect('class-1')]));
  saved(fixed, ['M-001', 'fix-1', 'implementer'], buildResult({ commits: `${workCommit(fixed)} fix(cli): correct the cart` }));
  leadRecord(fixed, [findingRow('F-01', 'Medium', 'fixed in 3c4d5e6', defect('class-1'))]);
  const lines = ['F-01: fixed, and no reviewer is saved in a step after review-1', 'fix-1: a fix with no review after it'];
  refused(fixed, {}, ...lines);
  refused(fixed, { blockers: noReviewer('review-1', 'security') }, ...lines);
  complete(fixed, { blockers: noReviewer('review-2', 'docs') });

  const only = reviewProject();
  saved(only, BUILD, buildResult());
  refused(only, { blockers: 'Agent: verifier (review-1): no result for F-01' }, 'review: no saved reviewer');
  complete(only, { blockers: noReviewer('review-1', 'docs') });

  const strict = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  saved(strict, BUILD, buildResult());
  refused(strict, { lenses: CORE.join(', '), blockers: noReviewer('review-1', 'security') }, ...CORE.filter((set) => set !== 'security').map((set) => `lens ${set}: no saved reviewer in the step review-1`));
});

test('a finding that a vote named as another defect of its group needs its own votes, and the others of the group need none', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  const blocks = ['class-1', 'class-2', 'class-3', 'class-4'].map((name) => defect(name));
  for (const [i, set] of CORE.entries()) saved(root, ['M-001', 'review-1', 'reviewer', set], review(i === 0 ? blocks : []));
  saved(root, ['M-001', 'review-1', 'merger'], 'group: F-01, F-02, F-03, F-04\n');
  const trace = (id: string, fields = {}) => saved(root, ['M-001', 'review-1', 'verifier', id, 'trace'], vote(fields));
  trace('F-01', { 'other defect': 'F-02: Medium src/store.ts:6 "String(title)": it keeps an empty title; F-03 is another defect too' });
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([]));
  leadRecord(root, blocks.map((block, i) => findingRow(`F-0${i + 1}`, 'Medium', i === 1 ? 'rejected: the title is right' : 'fixed in 3c4d5e6', block)));
  const lenses = CORE.join(', ');
  refused(root, { lenses }, 'F-02: rejected with 0 of 1 votes', 'F-03: fixed with 0 of 1 votes');
  trace('F-02');
  trace('F-03');
  complete(root, { lenses });
});
