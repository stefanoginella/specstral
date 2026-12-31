import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, LEAD, addResult, buildResult, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, testsResult, workCommit, type Block, type UnitKind, type WorkFields } from './helpers.ts';

// `specstral result add <ID> <step> review-lead` compares a complete result with the saved results and the record, and
// refuses it while a step of the review is missing (M-053.AC-03, .specstral/architecture/review-lead.md ## Checks
// against the review): the lenses, the rows, and the review after a fix. The votes: result-lead-votes.test.ts.

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const refused = (root: string, fields: WorkFields, ...problems: string[]) => refusedForm(root, LEAD, leadResult(fields), problems, 'result-review');
const complete = (root: string, fields: WorkFields = {}, step = 'lead-1') => assert.match(saved(root, ['M-001', step, 'review-lead'], leadResult(fields)), new RegExp(`^saved: review-lead ${step}, complete, `));
const reviewers = (root: string, step: string, ...sets: string[]) => {
  for (const set of sets) saved(root, ['M-001', step, 'reviewer', set], review([]));
};
// A lean docs unit whose first review saved these findings.
const reviewed = (...blocks: Block[]) => {
  const root = reviewProject();
  saved(root, ['M-001', 'review-1', 'reviewer', 'docs'], review(blocks));
  return root;
};
const [ONE, TWO] = [defect('class-1'), defect('class-2')];

test('M-053.AC-03: a complete result of a unit with no saved reviewer is refused, with no line on a lens', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult());
  refused(root, { lenses: 'docs, security' }, 'review: no saved reviewer');
});

test('M-053.AC-03: a lens set of the result needs a saved reviewer in the first review step, and one of a later step does not count', () => {
  const root = reviewed();
  reviewers(root, 'review-2', 'security');
  refused(root, { lenses: 'docs, security, performance' }, 'lens security: no saved reviewer in the step review-1', 'lens performance: no saved reviewer in the step review-1');
  complete(root);
});

const ALWAYS: Array<[kind: UnitKind, sets: string[]]> = [
  [{ type: 'feature', rigor: 'lean' }, ['combined']],
  [{ type: 'guard', rigor: 'lean' }, ['guard']],
  [{ type: 'docs', rigor: 'lean' }, ['docs']],
  [{ type: 'feature', rigor: 'strict' }, CORE],
  [{ type: 'guard', rigor: 'strict' }, CORE.slice(0, 4)],
  [{ type: 'docs', rigor: 'strict' }, ['spec/intent', 'documentation quality']],
];
for (const [kind, sets] of ALWAYS) {
  test(`M-053.AC-03: in a ${kind.rigor} ${kind.type} unit, a complete result needs ${sets.join(', ')}, also when it gives a reason for a skipped one`, () => {
    const root = reviewProject({ kind });
    reviewers(root, 'review-1', 'performance');
    const missing = sets.map((set) => `lens ${set}: always runs in this review, and is not in lenses`);
    refused(root, { lenses: 'performance' }, ...missing);
    refused(root, { lenses: 'performance', 'skipped lenses': `${sets[0]}: a small diff` }, ...missing);
    reviewers(root, 'review-1', ...sets);
    complete(root, { lenses: ['performance', ...sets].join(', ') });
  });
}

test('M-053.AC-03: in the review of a uat fix, only the lens set combined always runs, also in a strict unit', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  reviewers(root, 'uat-1', 'security');
  refused(root, { lenses: 'security' }, 'lens combined: always runs in this review, and is not in lenses');
  reviewers(root, 'uat-1', 'combined');
  complete(root, { lenses: 'combined, security', issues: 'issue-1: fixed in 3c4d5e6 (red: 1 failing)' });
});

test('M-053.AC-03: the review of a uat fix needs the lens set combined, also after a complete lead of the build', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'lean' } });
  reviewers(root, 'review-1', 'combined');
  complete(root, { lenses: 'combined' });
  reviewers(root, 'uat-1', 'security');
  refusedForm(root, ['M-001', 'lead-2', 'review-lead'], leadResult({ lenses: 'security' }), ['lens combined: always runs in this review, and is not in lenses'], 'result-review');
});

test('M-053.AC-03: after a complete result, the next lead needs a reviewer of its own, and no lens of the first review', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  reviewers(root, 'review-1', ...CORE);
  complete(root, { lenses: CORE.join(', ') });
  const second = ['M-001', 'lead-2', 'review-lead'];
  refusedForm(root, second, leadResult({ lenses: 'combined' }), ['review: no saved reviewer'], 'result-review');
  reviewers(root, 'review-2', 'combined');
  refusedForm(root, second, leadResult({ lenses: 'combined, security' }), ['lens security: no saved reviewer in the step review-2'], 'result-review');
  complete(root, { lenses: 'combined' }, 'lead-2');
});

test('M-053.AC-03: a stopped result ends no review, so the next lead counts the reviewers from before it', () => {
  const root = reviewed();
  saved(root, LEAD, leadResult({ result: 'stopped', 'to ask': 'F-02: a lock file or a retry?' }));
  reviewers(root, 'review-2', 'combined');
  complete(root, {}, 'lead-2');
});

test('M-053.AC-03: a saved Medium, High, or Critical finding with no row is refused, and a Low one is not', () => {
  const root = reviewed(ONE, defect('class-2', { severity: 'High' }), defect('class-3', { severity: 'Critical' }), defect('class-4', { severity: 'Low' }));
  leadRecord(root, [findingRow('F-01', 'Medium', 'blocker', ONE)]);
  refused(root, { blockers: 'F-01: open after fix round 2' }, 'F-02: no row in ## Findings', 'F-03: no row in ## Findings');
});

test('M-053.AC-03: a row of any severity with an empty result is refused, also one that no reviewer saved', () => {
  const root = reviewed(ONE, defect('class-2', { severity: 'Low' }));
  const rows = (result: string) => [findingRow('F-01', 'Medium', result, ONE), findingRow('F-02', 'Low', result, TWO), `| F-03 | High | high | no | checker | npm run lint | check-failed: 2 errors | ${result} |`];
  leadRecord(root, rows(''));
  refused(root, {}, 'F-01: no result in ## Findings', 'F-02: no result in ## Findings', 'F-03: no result in ## Findings');
  leadRecord(root, rows('blocker'));
  complete(root, { blockers: 'F-01: open after fix round 2' });
});

test('M-053.AC-03: a finding of fixed: whose row does not say "fixed in" is refused', () => {
  const root = reviewed(ONE, TWO);
  reviewers(root, 'review-2', 'docs');
  leadRecord(root, [findingRow('F-01', 'Medium', 'blocker', ONE), findingRow('F-02', 'Medium', 'fixed in 3c4d5e6', TWO)]);
  const blockers = 'F-01: open after fix round 2';
  refused(root, { fixed: 'F-01, F-02', blockers }, 'F-01: is in fixed, and its row in ## Findings does not say "fixed in"');
  complete(root, { fixed: 'F-02', blockers });
});

test('M-053.AC-03: a fixed finding of any severity needs a reviewer in a later review step', () => {
  for (const severity of ['Medium', 'Low']) {
    const root = reviewed({ ...ONE, severity });
    leadRecord(root, [findingRow('F-01', severity, 'fixed in 3c4d5e6 (red: 1 failing: x)', ONE)]);
    const line = 'F-01: fixed, and no reviewer is saved in a step after review-1';
    refused(root, { fixed: 'F-01' }, line);
    // An extra reviewer of the same step has not seen the fix.
    reviewers(root, 'review-1', 'security');
    refused(root, { fixed: 'F-01' }, line);
    reviewers(root, 'review-2', 'docs');
    complete(root, { fixed: 'F-01' });
  }
});

test('M-053.AC-03: a fixed finding that came back needs a reviewer in a step after the one that reported it again', () => {
  const root = reviewed(ONE);
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'docs'], review([ONE])), 'again: F-01');
  leadRecord(root, [findingRow('F-01', 'Medium', 'fixed in 7a8b9c0', ONE)]);
  refused(root, { fixed: 'F-01' }, 'F-01: fixed, and no reviewer is saved in a step after review-2');
  reviewers(root, 'review-3', 'docs');
  complete(root, { fixed: 'F-01' });
});

test('M-053.AC-03: a finding that is fixed in the close commit needs no later review', () => {
  const root = reviewed(ONE);
  leadRecord(root, [findingRow('F-01', 'Medium', 'fixed in the close commit', ONE)]);
  complete(root, { fixed: 'F-01' });
});

test('M-053.AC-03: a saved fix agent with a commit needs a reviewer that is saved after it, and one with no commit does not', () => {
  const implementer = (root: string, step: string, commits = `\n  - ${workCommit(root, `fix(cli): correct the cart in ${step}`)} fix(cli): correct the cart`) => saved(root, ['M-001', step, 'implementer'], buildResult({ commits }));
  // The step of an implementer of the build is no fix.
  const built = reviewed();
  implementer(built, 'build-1');
  complete(built);

  const root = reviewed();
  implementer(root, 'fix-1');
  refused(root, {}, 'fix-1: a fix with no review after it');
  reviewers(root, 'review-2', 'docs');
  implementer(root, 'fix-2', 'none');
  complete(root);
});

test('M-053.AC-03: a saved test-writer with a commit needs a reviewer that is saved after it, also when each finding has its later review', () => {
  const tests = (root: string, step: string) => saved(root, ['M-001', step, 'test-writer'], testsResult(workCommit(root, `test(cli): correct the test in ${step}`, 'test/cart.test.ts')));
  const root = reviewProject();
  // The AC tests of the build came before the review.
  tests(root, 'tests-1');
  saved(root, ['M-001', 'review-1', 'reviewer', 'docs'], review([ONE]));
  leadRecord(root, [findingRow('F-01', 'Medium', 'fixed in 3c4d5e6 (red: 1 failing: x)', ONE)]);
  reviewers(root, 'review-2', 'docs');
  tests(root, 'tests-2');
  const changed = { fixed: 'F-01', 'AC changes': 'D-07: AC-02 also refuses an empty title' };
  refused(root, changed, 'tests-2: an AC test with no review after it');
  reviewers(root, 'review-3', 'docs');
  complete(root, changed);
});

test('M-053.AC-03: a blocker of a finding or of an agent is allowed in a complete result, because the user decides it later', () => {
  const root = reviewed(ONE);
  leadRecord(root, [findingRow('F-01', 'Medium', 'blocker', ONE)], ['- F-01: open after fix round 2', '- Agent: verifier (review-1): no result']);
  complete(root, { blockers: '\n  - F-01: open after fix round 2\n  - Agent: verifier (review-1): no result' });
});

test('M-053.AC-03: a blocker of an agent takes the place of no reviewer: a missing lens is refused with the same lines as without the blocker', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  const lenses = CORE.join(', ');
  const blocker = "Agent: reviewer 'security' (review-1): no result in its return shape";
  reviewers(root, 'review-1', 'spec/intent', 'correctness', 'simplicity');
  for (const blockers of ['none', blocker]) refused(root, { lenses, blockers }, 'lens security: no saved reviewer in the step review-1', 'lens test quality: no saved reviewer in the step review-1');
  reviewers(root, 'review-1', 'security', 'test quality');
  complete(root, { lenses, blockers: blocker });
});

test('M-053.AC-03: a stopped result is compared only with the rows, and an empty result of a row is right there', () => {
  const root = reviewed(ONE, TWO);
  const stopped = { result: 'stopped', lenses: 'docs, security', 'to ask': 'F-01: a lock file or a retry?' };
  leadRecord(root, [findingRow('F-01', 'Medium', '', ONE)]);
  refused(root, { ...stopped, fixed: 'F-01' }, 'F-01: is in fixed, and its row in ## Findings does not say "fixed in"', 'F-02: no row in ## Findings');
  // The fix of F-02 has no later review yet.
  leadRecord(root, [findingRow('F-01', 'Medium', '', ONE), findingRow('F-02', 'Medium', 'fixed in 3c4d5e6', TWO)]);
  assert.equal(saved(root, LEAD, leadResult({ ...stopped, fixed: 'F-02' })), 'saved: review-lead lead-1, stopped, fixed: 1, blockers: 0, to ask: 1');
});

test('M-053.AC-03: the problems of the review are all named in one refusal, and the exit code is 1', () => {
  const root = reviewed(ONE, TWO, defect('class-3'));
  leadRecord(root, [findingRow('F-01', 'Medium', 'fixed in 3c4d5e6', ONE), findingRow('F-02', 'Medium', '', TWO)]);
  refused(
    root,
    { lenses: 'security', fixed: 'F-01' },
    'lens security: no saved reviewer in the step review-1',
    'lens docs: always runs in this review, and is not in lenses',
    'F-03: no row in ## Findings',
    'F-02: no result in ## Findings',
    'F-01: fixed, and no reviewer is saved in a step after review-1',
  );
  assert.equal(addResult(root, LEAD, leadResult()).status, 1);
});
