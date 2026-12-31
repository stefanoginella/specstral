import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEAD, addResult, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, vote, type Block, type WorkFields } from './helpers.ts';

// A complete result of a review lead needs the votes of each finding that was fixed or rejected
// (M-053.AC-03, .specstral/architecture/review-lead.md ## Checks against the review).

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const METHOD = { any: '2 trace', reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec' };
type Method = keyof typeof METHOD;

// A unit whose first review saved these findings, and a second one that saw their fixes. Each unit is a feature.
function reviewed(rigor: 'lean' | 'strict', ...blocks: Block[]) {
  const root = reviewProject({ kind: { type: 'feature', rigor } });
  const sets = rigor === 'lean' ? ['combined'] : CORE;
  for (const [i, set] of sets.entries()) saved(root, ['M-001', 'review-1', 'reviewer', set], review(i === 0 ? blocks : []));
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([]));
  const lenses = sets.join(', ');
  return {
    root,
    votes: (id: string, methods: Method[], step = 'review-1') => {
      for (const method of methods) saved(root, ['M-001', step, 'verifier', id, method], vote({ method: METHOD[method] }));
    },
    rows: (...results: string[]) => leadRecord(root, results.map((result, i) => findingRow(`F-0${i + 1}`, blocks[i]!.severity!, result, blocks[i]))),
    refused: (...problems: string[]) => refusedForm(root, LEAD, leadResult({ lenses }), problems, 'result-review'),
    complete: (fields: WorkFields = {}) => assert.match(saved(root, LEAD, leadResult({ lenses, ...fields })), /^saved: review-lead lead-1, complete, /),
  };
}
const FIXED = 'fixed in 3c4d5e6 (red: 1 failing: x)';
const REJECTED = 'rejected: src/store.ts:6 "String(title)" keeps the title';

test('M-053.AC-03: in a strict unit, a Medium finding needs 1 vote, and a High or Critical one 3, when it was fixed or rejected', () => {
  for (const [severity, needed] of [['Medium', 1], ['High', 3], ['Critical', 3]] as const) {
    for (const [result, word] of [[FIXED, 'fixed'], [REJECTED, 'rejected']] as const) {
      const unit = reviewed('strict', defect('class-1', { severity }));
      unit.rows(result);
      const methods: Method[] = ['reproduce', 'trace', 'spec'];
      for (let given = 0; given < needed; given++) {
        unit.refused(`F-01: ${word} with ${given} of ${needed} votes`);
        unit.votes('F-01', [methods[given]!]);
      }
      unit.complete();
    }
  }
});

test('M-053.AC-03: in a lean unit, a High or Critical finding without confidence high needs 1 vote, and no other finding needs one', () => {
  for (const severity of ['High', 'Critical']) {
    for (const confidence of ['medium', 'low']) {
      const unit = reviewed('lean', defect('class-1', { severity, confidence }));
      unit.rows(REJECTED);
      unit.refused('F-01: rejected with 0 of 1 votes');
      unit.votes('F-01', ['any']);
      unit.complete();
    }
  }
  const free = reviewed('lean', defect('class-1', { severity: 'High' }), defect('class-2', { severity: 'Critical' }), defect('class-3', { confidence: 'low' }), defect('class-4', { severity: 'Low', confidence: 'low' }));
  free.rows(FIXED, FIXED, REJECTED, REJECTED);
  free.complete();
});

test('M-053.AC-03: a finding that was neither fixed nor rejected needs no votes', () => {
  const unit = reviewed('strict', defect('class-1', { severity: 'High' }), defect('class-2'));
  unit.rows('blocker', 'listed: no reproduction (a file with no title)');
  unit.complete({ blockers: 'F-01: open after fix round 2' });
});

test('M-053.AC-03: a method counts once, and votes of each step count', () => {
  const unit = reviewed('strict', defect('class-1', { severity: 'High' }));
  unit.rows(FIXED);
  unit.votes('F-01', ['trace']);
  unit.votes('F-01', ['trace', 'spec'], 'review-2');
  unit.refused('F-01: fixed with 2 of 3 votes');
  unit.votes('F-01', ['reproduce'], 'review-2');
  unit.complete();
});

test('M-053.AC-03: the votes go by the saved severity, also when the row has a lower one', () => {
  const unit = reviewed('strict', defect('class-1', { severity: 'High' }));
  unit.votes('F-01', ['trace']);
  leadRecord(unit.root, [findingRow('F-01', 'Medium', FIXED, defect('class-1'))]);
  unit.refused('F-01: fixed with 1 of 3 votes');
});

test('M-053.AC-03: a pre-existing finding, and one of a group that is not its main one, need no votes', () => {
  const unit = reviewed('strict', defect('class-1'), defect('class-2'), defect('class-3', { 'pre-existing': 'yes' }));
  saved(unit.root, ['M-001', 'review-1', 'merger'], 'group: F-01, F-02\n');
  unit.rows(FIXED, 'fixed in 3c4d5e6', 'rejected: no part of this unit');
  unit.refused('F-01: fixed with 0 of 1 votes');
  unit.votes('F-01', ['trace']);
  unit.complete();
});

test('M-053.AC-03: a pre-existing main finding needs its votes when another finding of its group is of this unit', () => {
  const unit = reviewed('strict', defect('class-1', { severity: 'High', 'pre-existing': 'yes' }), defect('class-2'));
  saved(unit.root, ['M-001', 'review-1', 'merger'], 'group: F-01, F-02\n');
  unit.rows(FIXED, FIXED);
  unit.refused('F-01: fixed with 0 of 3 votes');
});

test('M-053.AC-03: in a lean unit, a High main finding needs no vote when another finding of its group has confidence high', () => {
  const unit = reviewed('lean', defect('class-1', { severity: 'High', confidence: 'low' }), defect('class-2', { confidence: 'high' }));
  unit.rows(FIXED, FIXED);
  unit.refused('F-01: fixed with 0 of 1 votes');
  saved(unit.root, ['M-001', 'review-1', 'merger'], 'group: F-01, F-02\n');
  unit.complete();
});

test('M-053.AC-03: a finding that is rejected for its quote, and one that no reviewer saved, need no votes', () => {
  const root = reviewProject({ kind: { type: 'feature', rigor: 'strict' } });
  const wrong = defect('class-1', { severity: 'High', location: 'src/store.ts:6', quote: 'no such text' });
  // The first try with a wrong quote is refused, and the second one saves the finding as rejected.
  assert.equal(addResult(root, ['M-001', 'review-1', 'reviewer', 'spec/intent'], review([wrong])).status, 1);
  saved(root, ['M-001', 'review-1', 'reviewer', 'spec/intent'], review([wrong]));
  for (const set of CORE.slice(1)) saved(root, ['M-001', 'review-1', 'reviewer', set], review([]));
  leadRecord(root, [findingRow('F-01', 'High', 'rejected: quote not found: src/store.ts:6', wrong), '| F-02 | High | high | no | checker | npm run lint | check-failed: 2 errors | fixed in 3c4d5e6 |']);
  assert.match(saved(root, LEAD, leadResult({ lenses: CORE.join(', ') })), /^saved: review-lead lead-1, complete, /);
});

test('M-053.AC-03: a blocker of an agent takes the place of no vote: a finding with too few is refused with the same lines as without the blocker', () => {
  const unit = reviewed('strict', defect('class-1'), defect('class-2', { severity: 'High' }));
  unit.rows(FIXED, REJECTED);
  unit.votes('F-02', ['trace']);
  const blocker = 'Agent: verifier (review-1): no result for F-02 in its return shape';
  for (const blockers of ['none', blocker]) refusedForm(unit.root, LEAD, leadResult({ lenses: CORE.join(', '), blockers }), ['F-01: fixed with 0 of 1 votes', 'F-02: rejected with 1 of 3 votes'], 'result-review');
  unit.votes('F-01', ['trace']);
  unit.votes('F-02', ['reproduce', 'spec']);
  unit.complete({ blockers: blocker });
});
