import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, RESULTS, TRACE, addResult, defect, kind, listed, refusal, refusedForm, review, reviewProject, saved, tree, vote } from './helpers.ts';

// The number at the start of `other defect:` takes a finding out of its group, so it names another finding of the
// group of the voted one (M-049.AC-10, .specstral/architecture/finding-groups.md ## Refusals; M-049 F-09, F-25).

const REAL = 'Medium src/store.ts:6 "String(title)": another defect';
const other = (text: string) => vote({ 'other defect': text });
const wrong = (id: string, voted: string) => `vote, other defect: ${id} is no other finding of a group of ${voted}`;
const TRACE_F03 = ['M-001', 'review-1', 'verifier', 'F-03', 'trace'];
const LATER = ['M-001', 'review-2', 'verifier', 'F-01', 'trace'];

// F-01 and F-02 are one group, and F-03 is in none.
function grouped(): string {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2'), defect('class-3')])), 'saved: F-01, F-02, F-03');
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-01 with F-02');
  return root;
}

for (const [what, args, id, voted] of [
  ['an unknown finding', TRACE, 'F-99', 'F-01'],
  ['a finding outside the group', TRACE, 'F-03', 'F-01'],
  ['the voted finding itself', TRACE, 'F-01', 'F-01'],
  ['a finding of a group that the voted one is not in', TRACE_F03, 'F-01', 'F-03'],
  ['a finding outside the group, in a later step', LATER, 'F-03', 'F-01'],
] as const) {
  test(`M-049.AC-10: a vote is refused, and nothing is saved, when its other defect starts with the number of ${what}`, () => {
    refusedForm(grouped(), [...args], other(`${id}: ${REAL}`), [wrong(id, voted)]);
  });
}

test('M-049.AC-10: with no saved groups, a vote whose other defect starts with a number is refused', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  refusedForm(root, TRACE, other(`F-02: ${REAL}`), [wrong('F-02', 'F-01')]);
});

test('M-049.AC-10: a wrong number of the other defect is refused before a wrong quote', () => {
  refusedForm(grouped(), TRACE, other('F-99: Medium src/store.ts:11 "items.slice(1)": the first item is missing'), [wrong('F-99', 'F-01')]);
});

test('M-049.AC-10: a vote that names the other finding of the group is saved, in the step of the group and in a later step', () => {
  const root = grouped();
  for (const [args, step] of [[TRACE, 'review-1'], [LATER, 'review-2']] as const) {
    assert.equal(saved(root, [...args], other(`F-02: ${REAL}`)), 'saved: F-01 trace confirmed');
    assert.deepEqual(kind(listed(root, step), 'other defect'), [`other defect: F-01 trace | F-02: ${REAL}`]);
  }
});

// A finding number is `F-02`: the session looks for that form in the list, so another form is no number.
for (const [what, text] of [
  ['a right citation of a secret file', 'Low config/service.key "secret file": git tracks it'],
  ['a right citation of a line', REAL],
] as const) {
  test(`M-049.AC-10: a number in lower case before ${what} is refused for the form of the other defect, and not for the quote`, () => {
    const root = grouped();
    const before = tree(join(root, RESULTS));
    const { head, problems } = refusal(addResult(root, TRACE, other(`f-02: ${text}`)));
    assert.equal(head, 'result-form: 1 problem, nothing saved:');
    assert.equal(problems.length, 1);
    assert.ok(problems[0]!.startsWith('vote, other defect: "f-02: '), problems[0]);
    assert.deepEqual(tree(join(root, RESULTS)), before);
    assert.equal(saved(root, TRACE, other(`F-02: ${text}`)), 'saved: F-01 trace confirmed');
  });
}
