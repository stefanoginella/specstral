import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEAD, defect, findingRow, leadRecord, leadResult, refusedForm, review, reviewProject, saved, type Block, type WorkFields } from './helpers.ts';

// A complete result of a review lead leaves no finding of its review open without telling the user: the result of the
// row ends the finding, or `blockers` names it (M-053.AC-03, .specstral/architecture/review-lead.md ## Checks against
// the review).

const lead = (step: string) => ['M-001', step, 'review-lead'];
const refused = (root: string, fields: WorkFields, problems: string[], step = 'lead-1') => refusedForm(root, lead(step), leadResult(fields), problems, 'result-review');
const complete = (root: string, fields: WorkFields = {}, step = 'lead-1') => assert.match(saved(root, lead(step), leadResult(fields)), new RegExp(`^saved: review-lead ${step}, complete, `));
const docs = (root: string, step: string, blocks: Block[]) => saved(root, ['M-001', step, 'reviewer', 'docs'], review(blocks));
// A lean docs unit, which needs no votes at confidence high, whose first review saved these findings.
const reviewed = (...blocks: Block[]) => {
  const root = reviewProject();
  docs(root, 'review-1', blocks);
  return root;
};
const doesNotEnd = (id: string, severity: string) => `${id}: its result in ## Findings does not end a ${severity} finding`;

test('M-053.AC-03: a row that says "blocker" is refused when no entry of blockers has its number, for each severity from Medium', () => {
  for (const severity of ['Medium', 'High', 'Critical']) {
    const [one, two] = [defect('class-1', { severity }), defect('class-2', { severity })];
    const root = reviewed(one, two);
    leadRecord(root, [findingRow('F-01', severity, 'blocker', one), findingRow('F-02', severity, 'blocker', two)]);
    const line = (id: string) => `${id}: its row says "blocker", and blockers does not name it`;
    refused(root, {}, [line('F-01'), line('F-02')]);
    refused(root, { blockers: 'F-02: open after fix round 2' }, [line('F-01')]);
    complete(root, { blockers: '\n  - F-01: open after fix round 2\n  - F-02: open after fix round 2' });
  }
});

test('M-053.AC-03: a row whose result ends no finding of its severity is refused, and only a Medium one can be listed', () => {
  for (const severity of ['Medium', 'High', 'Critical']) {
    const one = defect('class-1', { severity });
    const root = reviewed(one);
    const listed = 'listed: no reproduction (a file with no title)';
    for (const result of ['looks fine', 'the same defect as F-09', 'accepted: a known risk', ...(severity === 'Medium' ? [] : [listed])]) {
      leadRecord(root, [findingRow('F-01', severity, result, one)]);
      refused(root, {}, [doesNotEnd('F-01', severity)]);
    }
    leadRecord(root, [findingRow('F-01', severity, severity === 'Medium' ? listed : 'rejected: src/store.ts:6 "String(title)" keeps the title', one)]);
    complete(root);
  }
});

test('M-053.AC-03: "accepted" ends a finding only after a stopped result in the same review, because only the user accepts one', () => {
  const [one, two] = [defect('class-1', { severity: 'High' }), defect('class-2', { severity: 'High' })];
  const root = reviewed(one);
  const accepted = [findingRow('F-01', 'High', 'accepted: a known risk', one)];
  leadRecord(root, accepted);
  refused(root, {}, [doesNotEnd('F-01', 'High')]);
  saved(root, LEAD, leadResult({ result: 'stopped', 'to ask': 'F-01: accept it, or a lock file?' }));
  complete(root, {}, 'lead-2');
  // The stop belongs to the review that lead-2 ended.
  docs(root, 'review-2', [two]);
  leadRecord(root, [...accepted, findingRow('F-02', 'High', 'accepted: a known risk', two)]);
  refused(root, {}, [doesNotEnd('F-02', 'High')], 'lead-3');
});

test('M-053.AC-03: the result of a row is free for a Low finding, a pre-existing one, one of a group that is not its main one, and one of an earlier review', () => {
  const blocks = [defect('class-1', { severity: 'High' }), defect('class-2', { severity: 'High' }), defect('class-3', { severity: 'High', 'pre-existing': 'yes' }), defect('class-4', { severity: 'Low' })];
  const root = reviewed(...blocks);
  saved(root, ['M-001', 'review-1', 'merger'], 'group: F-01, F-02\n');
  const rows = (first: string, other: string) => leadRecord(root, blocks.map((block, i) => findingRow(`F-0${i + 1}`, block.severity!, i === 0 ? first : other, block)));
  for (const other of ['blocker', 'the user decides it later']) {
    rows('the user decides it later', other);
    refused(root, {}, [doesNotEnd('F-01', 'High')]);
  }
  rows('rejected: src/store.ts:6 "String(title)" keeps the title', 'blocker');
  complete(root);
  docs(root, 'review-2', []);
  rows('accepted: a known risk', 'blocker');
  complete(root, {}, 'lead-2');
});

test('M-053.AC-03: a stopped result can leave a finding open with no entry of blockers', () => {
  const [one, two] = [defect('class-1', { severity: 'High' }), defect('class-2')];
  const root = reviewed(one, two);
  leadRecord(root, [findingRow('F-01', 'High', 'blocker', one), findingRow('F-02', 'Medium', 'waits for the answer', two)]);
  assert.equal(saved(root, LEAD, leadResult({ result: 'stopped', 'to ask': 'F-02: a lock file or a retry?' })), 'saved: review-lead lead-1, stopped, fixed: 0, blockers: 0, to ask: 1');
});
