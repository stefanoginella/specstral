import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, workCommit, type Block, type UnitKind, type WorkFields } from './helpers.ts';

// Which saved reviewers and findings are the review of a lead (.specstral/architecture/review-lead.md ## Checks against
// the review). A right result that is refused makes the lead start agents again for work that is done.

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const STRICT: UnitKind = { type: 'feature', rigor: 'strict' };
const lead = (step: string) => ['M-001', step, 'review-lead'];
const complete = (root: string, fields: WorkFields, step = 'lead-1') => assert.match(saved(root, lead(step), leadResult(fields)), new RegExp(`^saved: review-lead ${step}, complete, `));
const stopped = (root: string, lenses: string[]) => saved(root, lead('lead-1'), leadResult({ result: 'stopped', lenses: lenses.join(', '), 'to ask': 'F-01: keep it, or fix it?' }));
// The first of the lens sets reports the findings.
const reviewers = (root: string, step: string, sets: string[], blocks: Block[] = []) => {
  for (const [i, set] of sets.entries()) saved(root, ['M-001', step, 'reviewer', set], review(i === 0 ? blocks : []));
};
const HIGH = defect('class-1', { severity: 'High' });
const FIXED = findingRow('F-01', 'High', 'fixed in 3c4d5e6 (red: 1 failing: x)', HIGH);

const UAT: Array<[kind: UnitKind, first: string[]]> = [
  [{ type: 'docs', rigor: 'lean' }, ['docs']],
  [{ type: 'guard', rigor: 'lean' }, ['guard']],
  [{ type: 'docs', rigor: 'strict' }, ['spec/intent', 'documentation quality']],
  [{ type: 'guard', rigor: 'strict' }, CORE.slice(0, 4)],
];
for (const [kind, first] of UAT) {
  test(`M-053.AC-03: the review of a uat fix in a ${kind.rigor} ${kind.type} milestone needs the lens set ${kind.type}, not combined`, () => {
    const root = reviewProject({ kind });
    reviewers(root, 'review-1', first);
    complete(root, { lenses: first.join(', ') });
    reviewers(root, 'uat-1', ['security']);
    refusedForm(root, lead('lead-2'), leadResult({ lenses: 'security' }), [`lens ${kind.type}: always runs in this review, and is not in lenses`], 'result-review');
    reviewers(root, 'uat-1', [kind.type!]);
    complete(root, { lenses: kind.type }, 'lead-2');
  });
}

test('M-053.AC-03: when the build review ended with no complete result, the review of a uat fix has only its uat steps', () => {
  // The session closed the review after a stop, or ran it itself.
  for (const step of ['lead-2', 'lead-1']) {
    const root = reviewProject({ kind: STRICT });
    reviewers(root, 'review-1', CORE, [HIGH]);
    leadRecord(root, [findingRow('F-01', 'High', '', HIGH)]);
    if (step === 'lead-2') stopped(root, CORE);
    leadRecord(root, [findingRow('F-01', 'High', 'accepted: a known risk', HIGH)]);
    reviewers(root, 'uat-1', ['combined']);
    const wrong = [...CORE.map((lens) => `lens ${lens}: no saved reviewer in the step uat-1`), 'lens combined: always runs in this review, and is not in lenses'];
    refusedForm(root, lead(step), leadResult({ lenses: CORE.join(', ') }), wrong, 'result-review');
    complete(root, { lenses: 'combined' }, step);
  }
});

test('M-053.AC-03: a review of late code needs no lens of the first review, also when the session ran that one itself', () => {
  const root = reviewProject({ kind: STRICT });
  reviewers(root, 'review-1', CORE);
  reviewers(root, 'review-2', ['combined']);
  complete(root, { lenses: 'combined' });
});

test('M-053.AC-03: a review that stopped in its first step and ran again as the next one is complete with the reviewers of the next one', () => {
  const root = reviewProject({ kind: STRICT });
  reviewers(root, 'review-1', CORE.slice(0, 2));
  workCommit(root);
  reviewers(root, 'review-2', CORE);
  complete(root, { lenses: CORE.join(', ') });
});

test('M-053.AC-03: a finding of an earlier review that was fixed later needs no votes, because the user can have decided it', () => {
  // The session closed the review after a stop, as the user went on without the verifier; or the lead left a blocker.
  for (const first of ['stopped', 'complete']) {
    const root = reviewProject({ kind: STRICT });
    reviewers(root, 'review-1', CORE, [HIGH]);
    leadRecord(root, [findingRow('F-01', 'High', 'blocker', HIGH)]);
    if (first === 'stopped') stopped(root, CORE);
    else complete(root, { lenses: CORE.join(', '), blockers: 'F-01: open after fix round 2' });
    leadRecord(root, [FIXED]);
    reviewers(root, 'uat-1', ['combined']);
    complete(root, { lenses: 'combined', fixed: 'F-01', issues: 'issue-1: fixed in 3c4d5e6 (red: 1 failing)' }, 'lead-2');
  }
});

test('M-053.AC-03: a finding of an earlier review that this one reports again needs its votes', () => {
  const root = reviewProject({ kind: STRICT });
  reviewers(root, 'review-1', CORE, [HIGH]);
  leadRecord(root, [findingRow('F-01', 'High', 'blocker', HIGH)]);
  complete(root, { lenses: CORE.join(', '), blockers: 'F-01: open after fix round 2' });
  reviewers(root, 'uat-1', ['combined'], [HIGH]);
  leadRecord(root, [FIXED]);
  reviewers(root, 'uat-2', ['combined']);
  refusedForm(root, lead('lead-2'), leadResult({ lenses: 'combined', fixed: 'F-01' }), ['F-01: fixed with 0 of 3 votes'], 'result-review');
});
