import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, RESULTS, addResult, defect, refusal, refusedForm, review, saved, seededResults, tree } from './helpers.ts';

// `specstral result add <ID> <step> merger` refuses wrong groups, names each problem, and saves nothing
// (M-049.AC-02, .specstral/architecture/finding-groups.md ## Refusals).

// F-01 and F-02 come from the step review-0. The step review-1 saved F-03 to F-06, then F-07, which is rejected
// for its quote; F-01 came back in it.
function step(): string {
  const root = seededResults();
  const found = review([defect('class-3'), defect('class-4'), defect('class-5'), defect('class-6'), defect('class-7', { quote: 'Number(title)' }), defect('seed')]);
  assert.match(refusal(addResult(root, CORRECTNESS, found)).head, /^result-quote: 1 quote not found/);
  assert.equal(saved(root, CORRECTNESS, found), 'saved: F-03, F-04, F-05, F-06, F-07; again: F-01');
  return root;
}

const NO_FINDING = (group: number, id: string) => `group ${group}, ${id}: is no finding that the step review-1 saved first`;
const FORM = (n: number) => `line ${n}: is no "group: F-##, F-##" line`;

const REFUSED: Record<string, Array<[input: string, problems: string[]]>> = {
  'a line of another form, named by its place in stdin': [
    ['group: F-03, F-04\nF-05 is alone.\n', [FORM(2)]],
    ['\ngroup: F-03, F-04\n\nThese two are the same.\n', [FORM(4)]],
  ],
  'a group line whose numbers have another form, with that one problem': [
    ['group: F-03; F-04\n', [FORM(1)]],
    ['group: 3, 4\n', [FORM(1)]],
    ['group: F-3, F-04\n', [FORM(1)]],
    ['group: F-03, F-04 (the same line)\n', [FORM(1)]],
    ['group:\n', [FORM(1)]],
  ],
  'a group with fewer than 2 findings': [['group: F-03\n', ['group 1: names 1 finding, at least 2']]],
  'a finding twice in one group, which counts once': [
    ['group: F-03, F-04, F-03\n', ['group 1, F-03: given twice']],
    ['group: F-03, F-03\n', ['group 1, F-03: given twice', 'group 1: names 1 finding, at least 2']],
  ],
  'a finding in two groups': [['group: F-03, F-04\ngroup: F-05, F-04\n', ['group 2, F-04: is in group 1 too']]],
  'a number that is no finding of the unit': [['group: F-03, F-99\n', [NO_FINDING(1, 'F-99')]]],
  'a finding of an earlier step, also one that came back in this step': [
    ['group: F-03, F-02\n', [NO_FINDING(1, 'F-02')]],
    ['group: F-01, F-03\n', [NO_FINDING(1, 'F-01')]],
  ],
  'a finding that is rejected for its quote': [['group: F-03, F-07\n', ['group 1, F-07: is rejected for its quote']]],
  'no group and no "No groups." line': [
    ['', ['No groups.: missing']],
    ['rotate: SHOP_TOKEN (seen in src/config.ts:3)\n', ['No groups.: missing']],
  ],
  'a line of another form and no group, with both problems': [['These are all different.\n', [FORM(1), 'No groups.: missing']]],
  '"No groups." twice': [['No groups.\nNo groups.\n', ['No groups.: given twice']]],
  'groups and "No groups."': [
    ['group: F-03, F-04\ngroup: F-05, F-06\nNo groups.\n', ['No groups.: given with 2 groups']],
    ['group: F-03, F-04\nNo groups.\n', ['No groups.: given with 1 group']],
  ],
  'several problems at once, each one named': [
    [
      'group: F-03, F-99\nSee above.\ngroup: F-04\ngroup: F-07, F-03, F-05, F-05\n',
      [NO_FINDING(1, 'F-99'), FORM(2), 'group 2: names 1 finding, at least 2', 'group 3, F-07: is rejected for its quote', 'group 3, F-03: is in group 1 too', 'group 3, F-05: given twice'],
    ],
  ],
};

for (const [what, rows] of Object.entries(REFUSED)) {
  test(`M-049.AC-02: the merger is refused for ${what}`, () => {
    const root = step();
    for (const [input, problems] of rows) refusedForm(root, MERGER, input, problems);
  });
}

test('M-049.AC-02: after a refusal, the corrected groups are saved', () => {
  const root = step();
  refusedForm(root, MERGER, 'group: F-03, F-99\n', [NO_FINDING(1, 'F-99')]);
  assert.equal(saved(root, MERGER, 'group: F-03, F-04\n'), 'saved: F-03 with F-04');
});

for (const [first, line] of [
  ['group: F-03, F-04\n', 'saved: F-03 with F-04'],
  ['No groups.\n', 'saved: no groups'],
] as const) {
  test(`M-049.AC-02: a second merger result of a step is refused alone, and Next: gives the saved line "${line}"`, () => {
    const root = step();
    assert.equal(saved(root, MERGER, first), line);
    const before = tree(join(root, RESULTS));
    // The last input has other problems too.
    for (const input of ['group: F-04, F-05\n', 'No groups.\n', 'group: F-99\nSee above.\n']) {
      const { head, problems, next } = refusal(addResult(root, MERGER, input));
      assert.equal(head, 'result-merger: the step review-1 has saved groups already, and one merger counts.');
      assert.deepEqual(problems, []);
      assert.ok(next.includes(line), next);
    }
    assert.deepEqual(tree(join(root, RESULTS)), before);
  });
}
