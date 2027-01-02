import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEAD, buildResult, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, testsResult, vote, workCommit, type UnitKind, type WorkFields } from './helpers.ts';

// M-053 F-65: which lens sets make a later review step a re-review (.specstral/architecture/review-lead.md ## Checks
// against the review). `security` alone does not check whether a fix closes the other findings.

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const ONE = defect('class-1');
const refused = (root: string, fields: WorkFields, ...problems: string[]) => refusedForm(root, LEAD, leadResult(fields), problems, 'result-review');
const complete = (root: string, fields: WorkFields) => assert.match(saved(root, LEAD, leadResult(fields)), /^saved: review-lead lead-1, complete, /);
const reviewers = (root: string, step: string, ...sets: string[]) => {
  for (const set of sets) saved(root, ['M-001', step, 'reviewer', set], review([]));
};
// A unit whose first review saved F-01, which the fix agent of fix-1 then fixed.
function fixedUnit(kind: UnitKind, first: string[]): { root: string; fields: WorkFields } {
  const root = reviewProject({ kind });
  for (const [i, set] of first.entries()) saved(root, ['M-001', 'review-1', 'reviewer', set], review(i === 0 ? [ONE] : []));
  if (kind.rigor === 'strict') saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'any'], vote({ method: '2 trace' }));
  saved(root, ['M-001', 'fix-1', 'implementer'], buildResult({ commits: `${workCommit(root)} fix(cli): correct the cart` }));
  leadRecord(root, [findingRow('F-01', 'Medium', 'fixed in 3c4d5e6 (red: 1 failing: x)', ONE)]);
  return { root, fields: { lenses: first.join(', '), fixed: 'F-01' } };
}
const only = (sets: string) => [`F-01: fixed, and only ${sets} is saved in a step after review-1`, `fix-1: a fix with only ${sets} after it`];

test('M-053.AC-03: a fix whose re-review has only the security reviewer is refused, and combined beside it is accepted', () => {
  const { root, fields } = fixedUnit({ type: 'feature', rigor: 'strict' }, CORE);
  refused(root, fields, 'F-01: fixed, and no reviewer is saved in a step after review-1', 'fix-1: a fix with no review after it');
  reviewers(root, 'review-2', 'security');
  refused(root, fields, ...only('security'));
  reviewers(root, 'review-2', 'combined');
  complete(root, fields);
});

test('M-053.AC-03: an AC test with only other lens sets after it is refused with each of them once, in saved order', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'lean' } });
  reviewers(root, 'review-1', 'combined');
  saved(root, ['M-001', 'tests-2', 'test-writer'], testsResult(workCommit(root, 'test(cli): correct the test', 'test/cart.test.ts')));
  const fields = { lenses: 'combined' };
  refused(root, fields, 'tests-2: an AC test with no review after it');
  // Another reviewer of the step whose `combined` came before the commit.
  reviewers(root, 'review-1', 'security');
  refused(root, fields, 'tests-2: an AC test with only security after it');
  reviewers(root, 'review-2', 'performance', 'security');
  refused(root, fields, 'tests-2: an AC test with only security, performance after it');
  reviewers(root, 'review-3', 'combined');
  complete(root, fields);
});

for (const type of ['docs', 'guard']) {
  test(`M-053.AC-03: the lens set ${type} is a re-review in a ${type} unit, and not in a feature unit`, () => {
    const own = fixedUnit({ type, rigor: 'lean' }, [type]);
    reviewers(own.root, 'review-2', 'security');
    refused(own.root, own.fields, ...only('security'));
    reviewers(own.root, 'review-2', type);
    complete(own.root, own.fields);

    const feature = fixedUnit({ type: 'feature', rigor: 'lean' }, ['combined']);
    reviewers(feature.root, 'review-2', type);
    refused(feature.root, feature.fields, ...only(type));
  });
}

test('M-053.AC-03: a step with each lens that always runs is a re-review, and one with a missing lens is none', () => {
  const kinds: Array<[type: string, sets: string[]]> = [['feature', CORE], ['docs', ['spec/intent', 'documentation quality']]];
  for (const [type, sets] of kinds) {
    const { root, fields } = fixedUnit({ type, rigor: 'strict' }, sets);
    const [last, ...others] = [...sets].reverse() as [string, ...string[]];
    reviewers(root, 'review-2', ...others);
    refused(root, fields, ...only(others.join(', ')));
    // The missing lens in another step completes no step.
    reviewers(root, 'review-3', last);
    refused(root, fields, ...only([...others, last].join(', ')));
    reviewers(root, 'review-2', last);
    complete(root, fields);
  }
});
