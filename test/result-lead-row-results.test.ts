import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEAD, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, vote, type Block, type WorkFields } from './helpers.ts';

// How a complete result of a review lead reads the row and the reports of a finding (.specstral/architecture/
// review-lead.md ## Checks against the review): the result cell, a report of another defect, and a rejected finding
// that comes back.

const CORE = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality'];
const lenses = CORE.join(', ');
const REJECTED = 'rejected: src/store.ts:6 "String(title)" keeps the title';
const refused = (root: string, fields: WorkFields, ...problems: string[]) => refusedForm(root, LEAD, leadResult({ lenses, ...fields }), problems, 'result-review');
const complete = (root: string, fields: WorkFields = {}) => assert.match(saved(root, LEAD, leadResult({ lenses, ...fields })), /^saved: review-lead lead-1, complete, /);
function reviewed(first: Block, rigor = 'strict'): string {
  const root = reviewProject({ kind: { type: 'feature', rigor } });
  for (const [i, set] of (rigor === 'lean' ? ['combined'] : CORE).entries()) saved(root, ['M-001', 'review-1', 'reviewer', set], review(i === 0 ? [first] : []));
  return root;
}

test('M-053.AC-03: a "|" that is not escaped in the text or the result of a row hides no rejection, fix, blocker, or empty result', () => {
  const high = defect('class-1', { severity: 'High' });
  const root = reviewed(high);
  const row = (result: string, text = 'a defect') => leadRecord(root, [findingRow('F-01', 'High', result, high).replace('an invented defect', text)]);
  row('rejected: src/store.ts:6 "a || b" keeps the title');
  refused(root, {}, 'F-01: rejected with 0 of 3 votes');
  const fixed = ['F-01: fixed with 0 of 3 votes', 'F-01: fixed, and no reviewer is saved in a step after review-1'];
  row('fixed in 3c4d5e6 (red: 1 failing: a | b)');
  refused(root, {}, ...fixed);
  row('fixed in 3c4d5e6', '"a || b" drops the title');
  refused(root, { fixed: 'F-01' }, ...fixed);
  row('blocker | no reproduction');
  refused(root, {}, 'F-01: its row says "blocker", and blockers does not name it');
  row('', '"a || b" drops the title');
  refused(root, {}, 'F-01: no result in ## Findings');
});

test('M-053.AC-03: an entry of blockers that names a finding only in its text is no entry of its row', () => {
  const one = defect('class-1');
  const root = reviewed(one);
  leadRecord(root, [findingRow('F-01', 'Medium', 'blocker', one)]);
  refused(root, { blockers: 'Agent: implementer (fix-1): no result for F-01' }, 'F-01: its row says "blocker", and blockers does not name it');
});

test('M-053.AC-03: a fixed finding that the re-review closed needs no further review for a report of another defect on its line', () => {
  const one = defect('class-1');
  const other = { ...one, description: 'another defect on the same line' };
  const root = reviewed(one);
  saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'trace'], vote());
  const answered = (answer: string) => review([other]).replace('Checked:', `F-01: ${answer}\nChecked:`);
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], answered('closed: npm test passed after the fix')), 'again: F-01');
  const line = (step: string) => `F-01: fixed, and no reviewer is saved in a step after ${step}`;
  const fixed = findingRow('F-01', 'Medium', 'fixed in 3c4d5e6 (red: 1 failing: x)', one);
  const second = findingRow('F-02', 'Medium', REJECTED, one).replace('an invented defect', 'another defect on the same line (again: F-01)');
  // With no row of another defect, the report is the same one, which came back.
  leadRecord(root, [fixed]);
  refused(root, { fixed: 'F-01' }, line('review-2'));
  leadRecord(root, [fixed, second]);
  complete(root, { fixed: 'F-01' });

  // Without the answer "closed", the finding is open.
  const open = reviewed(one);
  saved(open, ['M-001', 'review-1', 'verifier', 'F-01', 'trace'], vote());
  saved(open, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], answered('open: src/store.ts:6 "String(title)" is still there'));
  leadRecord(open, [fixed, second]);
  refused(open, { fixed: 'F-01' }, line('review-2'));
});

test('M-053.AC-03: a fixed finding that no reviewer had to check again needs no further review when each report that came back has the row of another defect', () => {
  const one = defect('class-1');
  const root = reviewed(one);
  saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'trace'], vote());
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([]));
  const again = (step: string) => assert.equal(saved(root, ['M-001', step, 'reviewer', 'combined'], review([{ ...one, description: `another defect of ${step}` }])), 'again: F-01');
  const fixed = findingRow('F-01', 'Medium', 'fixed in 3c4d5e6 (red: 1 failing: x)', one);
  const other = (id: string) => findingRow(id, 'Medium', REJECTED, one).replace('an invented defect', 'another defect on the same line (again: F-01)');
  again('review-3');
  again('review-4');
  // One of the two reports can be the finding itself, which came back.
  leadRecord(root, [fixed, other('F-02')]);
  refused(root, { fixed: 'F-01' }, 'F-01: fixed, and no reviewer is saved in a step after review-4');
  leadRecord(root, [fixed, other('F-02'), other('F-03')]);
  complete(root, { fixed: 'F-01' });
});

for (const [rigor, sets, votes] of [['strict', lenses, 1], ['lean', 'combined', 0]] as const) {
  test(`M-053.AC-03: in a ${rigor} unit, a rejected Medium finding that comes back as High needs no new vote, and a fixed one needs the votes of a High one`, () => {
    const first = defect('class-1', { confidence: 'medium' });
    const root = reviewed(first, rigor);
    if (votes === 1) saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'any'], vote({ verdict: 'refuted' }));
    assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([{ ...first, severity: 'High' }])), 'again: F-01');
    saved(root, ['M-001', 'review-3', 'reviewer', 'combined'], review([]));
    leadRecord(root, [findingRow('F-01', 'High', 'fixed in 3c4d5e6', first)]);
    refused(root, { lenses: sets }, `F-01: fixed with ${votes} of ${rigor === 'strict' ? 3 : 1} votes`);
    leadRecord(root, [findingRow('F-01', 'High', REJECTED, first)]);
    complete(root, { lenses: sets });
  });
}

test('M-053.AC-03: a rejected finding that got a vote after it came back as High needs the votes of a High one', () => {
  const first = defect('class-1');
  const root = reviewed(first);
  saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'any'], vote({ verdict: 'refuted' }));
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([{ ...first, severity: 'High' }]));
  saved(root, ['M-001', 'review-2', 'verifier', 'F-01', 'trace'], vote({ verdict: 'refuted' }));
  leadRecord(root, [findingRow('F-01', 'High', REJECTED, first)]);
  refused(root, {}, 'F-01: rejected with 2 of 3 votes');
});

test('M-053.AC-03: a High finding can be listed when all its votes are there and the ones that did not refute it are lower', () => {
  const high = defect('class-1', { severity: 'High' });
  const NOT_ENDED = 'F-01: its result in ## Findings does not end a High finding';
  const METHODS = [['reproduce', '1 reproduce'], ['trace', '2 trace'], ['spec', '3 spec']] as const;
  const voted = (severities: string[], refuted?: string) => {
    const root = reviewed(high);
    for (const [i, severity] of severities.entries()) {
      const [name, method] = METHODS[i]!;
      saved(root, ['M-001', 'review-1', 'verifier', 'F-01', name], vote({ method, severity, ...(severity === refuted ? { verdict: 'refuted' } : {}) }));
    }
    leadRecord(root, [findingRow('F-01', 'Medium', 'listed: no reproduction (a file with no title)', high)]);
    return root;
  };
  complete(voted(['Low', 'Low', 'Low']));
  complete(voted(['Medium', 'Low', 'Medium']));
  complete(voted(['High', 'Medium', 'Low'], 'High'));
  refused(voted(['Medium', 'High', 'Low']), {}, NOT_ENDED);
  refused(voted(['Medium', 'Low']), {}, NOT_ENDED);
});

test('M-053.AC-03: a High finding on the backlog ends only after a stopped result, as an accepted one', () => {
  const high = defect('class-1', { severity: 'High' });
  const root = reviewed(high);
  const row = (result: string) => leadRecord(root, [findingRow('F-01', 'High', result, high)]);
  const NOT_ENDED = 'F-01: its result in ## Findings does not end a High finding';
  row('listed, B-012');
  refused(root, {}, NOT_ENDED);
  saved(root, LEAD, leadResult({ result: 'stopped', 'to ask': 'F-01: accept it, or a backlog row?' }));
  row('listed');
  refusedForm(root, ['M-001', 'lead-2', 'review-lead'], leadResult({ lenses }), [NOT_ENDED], 'result-review');
  row('listed, B-012');
  assert.match(saved(root, ['M-001', 'lead-2', 'review-lead'], leadResult({ lenses })), /^saved: review-lead lead-2, complete, /);
});
